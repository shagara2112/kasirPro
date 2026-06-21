import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

function generateInvoiceNo(date: Date, count: number): string {
  const yyyymmdd = date.toISOString().slice(0, 10).replace(/-/g, "");
  const nnn = (count + 1).toString().padStart(3, "0");
  return `PO-${yyyymmdd}-${nnn}`;
}

// GET: List purchase transactions
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const status = searchParams.get("status");
    const supplierId = searchParams.get("supplierId");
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

    if (supplierId) {
      where.supplierId = supplierId;
    }

    const [transactions, total] = await Promise.all([
      db.purchaseTransaction.findMany({
        where,
        include: {
          items: true,
          supplier: true,
        },
        orderBy: { date: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.purchaseTransaction.count({ where }),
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
    console.error("List purchase transactions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create purchase transaction
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessId,
      items,
      supplierId,
      paymentType,
      paymentMethodName,
      discount,
      paidAmount,
      note,
      dueDate,
      status,
      isCredit,
    } = body;

    if (!businessId || !items || !items.length) {
      return NextResponse.json(
        { error: "businessId and items are required" },
        { status: 400 }
      );
    }

    const result = await db.$transaction(async (tx) => {
      // 1. Validate products and prepare item data
      const itemData: Array<{
        productId: string;
        productName: string;
        quantity: number;
        unit: string;
        buyPrice: number;
        subtotal: number;
        businessId: string;
      }> = [];
      let subtotal = 0;

      for (const item of items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new Error(`Product ${item.productId} not found`);
        }

        const itemSubtotal = item.buyPrice * item.quantity;

        itemData.push({
          productId: product.id,
          productName: item.productName || product.name,
          quantity: item.quantity,
          unit: item.unit || product.unit || "pcs",
          buyPrice: item.buyPrice,
          subtotal: itemSubtotal,
          businessId,
        });

        subtotal += itemSubtotal;
      }

      // 2. Calculate tax (11%) and total
      const discountAmount = discount || 0;
      const taxableAmount = subtotal - discountAmount;
      const tax = Math.round(taxableAmount * 0.11);
      const total = taxableAmount + tax;

      // 3. Generate invoice number
      const today = new Date();
      const todayStart = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      );
      const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
      const todayCount = await tx.purchaseTransaction.count({
        where: {
          businessId,
          date: { gte: todayStart, lt: todayEnd },
        },
      });
      const invoiceNo = generateInvoiceNo(today, todayCount);

      // 4. Create purchase transaction
      const transaction = await tx.purchaseTransaction.create({
        data: {
          invoiceNo,
          date: today,
          subtotal,
          discount: discountAmount,
          tax,
          total,
          paidAmount: isCredit ? 0 : (paidAmount || 0),
          paymentType: paymentType || "cash",
          paymentMethodName: paymentMethodName || null,
          status: status || "received",
          isCredit: isCredit || false,
          dueDate: dueDate ? new Date(dueDate) : null,
          note: note || null,
          supplierId: supplierId || null,
          businessId,
          items: {
            create: itemData,
          },
        },
        include: {
          items: true,
          supplier: true,
        },
      });

      // 5. If status is "received", increment stock and update buyPrice
      if (transaction.status === "received") {
        for (const item of itemData) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });

          // Update buyPrice if the new buyPrice differs
          const product = await tx.product.findUnique({
            where: { id: item.productId },
          });

          if (product && product.buyPrice !== item.buyPrice) {
            await tx.product.update({
              where: { id: item.productId },
              data: { buyPrice: item.buyPrice },
            });
          }
        }
      }

      return transaction;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    console.error("Create purchase transaction error:", error);
    const message =
      error instanceof Error ? error.message : "Internal server error";
    const status =
      message.includes("not found") || message.includes("Insufficient")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}