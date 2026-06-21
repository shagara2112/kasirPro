import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";

function generateInvoiceNo(date: Date, count: number): string {
  const yyyymmdd = date.toISOString().slice(0, 10).replace(/-/g, "");
  const nnn = (count + 1).toString().padStart(3, "0");
  return `INV-${yyyymmdd}-${nnn}`;
}

// GET: List transactions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const status = searchParams.get("status");
    const customerId = searchParams.get("customerId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const where: Record<string, unknown> = { businessId };

    if (dateFrom || dateTo) {
      where.date = {};
      if (dateFrom) (where.date as Record<string, unknown>).gte = new Date(dateFrom);
      if (dateTo) (where.date as Record<string, unknown>).lte = new Date(dateTo);
    }

    if (status) {
      where.status = status;
    }

    if (customerId) {
      where.customerId = customerId;
    }

    const [transactions, total] = await Promise.all([
      db.transaction.findMany({
        where,
        include: {
          items: true,
          customer: true,
          outlet: true,
          voucher: true,
          returns: { select: { id: true, refundAmount: true, date: true }, orderBy: { date: "desc" } },
        },
        orderBy: { date: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.transaction.count({ where }),
    ]);

    return NextResponse.json({
      data: transactions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("List transactions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create transaction
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessId,
      items,
      customerId,
      outletId,
      employeeId,
      paymentType,
      paymentMethodName,
      discountType,    // flat, percentage, voucher
      discountValue,   // raw value
      discount,        // calculated discount amount in rupiah
      voucherId,
      taxRate,         // from business settings
      paidAmount,
      note,
      isCredit,
      orderType,       // sale, dine_in, takeaway, delivery (F&B)
      tableId,
      kotNumber,
    } = body;

    if (!businessId || !items || !items.length) {
      return NextResponse.json({ error: "businessId and items are required" }, { status: 400 });
    }

    if (isCredit && !customerId) {
      return NextResponse.json({ error: "Customer wajib dipilih untuk transaksi piutang" }, { status: 400 });
    }

    const effectiveTaxRate = taxRate || 11;

    const result = await db.$transaction(async (tx) => {
      // 1. Validate and prepare items, get product info
      const itemData: Array<{
        productId: string;
        productName: string;
        productPrice: number;
        quantity: number;
        unit: string;
        subtotal: number;
        buyPrice: number;
        profit: number;
        businessId: string;
      }> = [];
      let subtotal = 0;
      let totalProfit = 0;

      for (const item of items) {
        const product = await tx.product.findFirst({
          where: { id: item.productId, businessId },
        });

        if (!product) {
          throw new Error(`Product ${item.productId} not found`);
        }

        if (product.businessId !== businessId) {
          throw new Error(`Product ${item.productId} not found`);
        }

        if (product.isTrackStock && product.stock < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}`);
        }

        const itemSubtotal = product.sellPrice * item.quantity;
        const itemProfit = (product.sellPrice - product.buyPrice) * item.quantity;

        itemData.push({
          productId: product.id,
          productName: product.name,
          productPrice: product.sellPrice,
          quantity: item.quantity,
          unit: product.unit,
          subtotal: itemSubtotal,
          buyPrice: product.buyPrice,
          profit: itemProfit,
          businessId,
        });

        subtotal += itemSubtotal;
        totalProfit += itemProfit;

        // Deduct stock
        if (product.isTrackStock) {
          await tx.product.update({
            where: { id: product.id },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      // 2. Calculate discount and tax
      let discountAmount = 0;
      const effectiveDiscountType = discountType || "flat";
      const effectiveDiscountValue = discountValue || 0;

      if (effectiveDiscountType === "flat") {
        discountAmount = Math.min(effectiveDiscountValue, subtotal);
      } else if (effectiveDiscountType === "percentage") {
        discountAmount = Math.min(Math.round(subtotal * (effectiveDiscountValue / 100)), subtotal);
      } else if (effectiveDiscountType === "voucher" && voucherId) {
        // Validate voucher — scoped to this business, must be active & within validity
        const voucher = await tx.voucher.findFirst({ where: { id: voucherId, businessId } });
        if (voucher && voucher.isActive) {
          const nowDate = new Date();
          const notYetValid = voucher.validFrom && nowDate < voucher.validFrom;
          const expired = voucher.validUntil && nowDate > voucher.validUntil;
          const usageExceeded = voucher.usageLimit > 0 && voucher.usedCount >= voucher.usageLimit;
          const belowMin = subtotal < voucher.minPurchase;
          if (!notYetValid && !expired && !usageExceeded && !belowMin) {
            if (voucher.type === "percentage") {
              discountAmount = Math.round(subtotal * (voucher.value / 100));
              if (voucher.maxDiscount && discountAmount > voucher.maxDiscount) {
                discountAmount = Math.round(voucher.maxDiscount);
              }
            } else {
              discountAmount = Math.min(voucher.value, subtotal);
            }
            // Clamp to subtotal and increment used count
            discountAmount = Math.min(discountAmount, subtotal);
            await tx.voucher.update({
              where: { id: voucherId },
              data: { usedCount: { increment: 1 } },
            });
          }
        }
        // Use the server-computed discount (ignore untrusted client `discount` value)
      }

      const taxableAmount = subtotal - discountAmount;
      const tax = Math.round(taxableAmount * (effectiveTaxRate / 100));
      const total = taxableAmount + tax;
      const finalPaidAmount = isCredit ? 0 : (paidAmount || total);
      const changeAmount = isCredit ? 0 : (finalPaidAmount - total);

      // 3. Generate invoice number
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
      const todayCount = await tx.transaction.count({
        where: {
          businessId,
          date: { gte: todayStart, lt: todayEnd },
        },
      });
      const invoiceNo = generateInvoiceNo(today, todayCount);

      // 4. Create transaction
      const transaction = await tx.transaction.create({
        data: {
          invoiceNo,
          date: today,
          subtotal,
          discount: discountAmount,
          discountType: effectiveDiscountType,
          discountValue: effectiveDiscountValue,
          taxRate: effectiveTaxRate,
          tax,
          total,
          paidAmount: finalPaidAmount,
          changeAmount: Math.max(0, changeAmount),
          profit: totalProfit,
          paymentType: paymentType || "cash",
          paymentMethodName: paymentMethodName || null,
          status: isCredit ? "credit" : "completed",
          note: note || null,
          customerId: customerId || null,
          voucherId: effectiveDiscountType === "voucher" ? (voucherId || null) : null,
          employeeId: employeeId || null,
          outletId: outletId || null,
          orderType: orderType || "sale",
          tableId: tableId || null,
          kotNumber: kotNumber ?? null,
          businessId,
          items: {
            create: itemData,
          },
        },
        include: {
          items: true,
          customer: true,
          outlet: true,
          voucher: true,
        },
      });

      // 5. Update customer stats if customer exists
      if (customerId) {
        const customer = await tx.customer.findUnique({ where: { id: customerId } });
        if (customer) {
          const pointsEarned = Math.floor(total / 10000);
          await tx.customer.update({
            where: { id: customerId },
            data: {
              totalSpent: { increment: total },
              visitCount: { increment: 1 },
              points: { increment: pointsEarned },
            },
          });
        }
      }

      return transaction;
    });

    await recordAudit({
      businessId,
      action: "create",
      entity: "transaction",
      entityId: result.id,
      description: `Transaksi dibuat: ${result.invoiceNo} (${result.total})`,
      metadata: { invoiceNo: result.invoiceNo, total: result.total, isCredit },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    console.error("Create transaction error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message.includes("not found") || message.includes("Insufficient") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}