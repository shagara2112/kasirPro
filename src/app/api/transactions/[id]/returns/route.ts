import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";

function generateReturnNo(date: Date, count: number): string {
  const yyyymmdd = date.toISOString().slice(0, 10).replace(/-/g, "");
  const nnn = (count + 1).toString().padStart(3, "0");
  return `RET-${yyyymmdd}-${nnn}`;
}

// GET: List all returns for a transaction
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const businessId = new URL(request.url).searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const transaction = await db.transaction.findFirst({
      where: { id, businessId },
      select: { id: true, businessId: true },
    });

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    const returns = await db.transactionReturn.findMany({
      where: { transactionId: id, businessId },
      include: { items: true },
      orderBy: { date: "desc" },
    });

    return NextResponse.json({ data: returns });
  } catch (error) {
    console.error("List transaction returns error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create a return (retur) for a transaction
// Body: {
//   items: [{ transactionItemId, quantity }],
//   refundReason?: string,
//   refundedBy?: string,
//   businessId: string
// }
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { items, refundReason, refundedBy, businessId } = body;

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Pilih minimal satu item untuk diretur" },
        { status: 400 }
      );
    }

    const transaction = await db.transaction.findUnique({
      where: { id },
      include: {
        items: { include: { returnItems: true } },
        returns: { include: { items: true } },
      },
    });

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    if (transaction.businessId !== businessId) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    if (transaction.status === "void") {
      return NextResponse.json(
        { error: "Transaksi yang dibatalkan tidak dapat diretur" },
        { status: 400 }
      );
    }

    // Map of already-returned quantities per transaction item
    const returnedQtyMap = new Map<string, number>();
    for (const ret of transaction.returns) {
      for (const ri of ret.items) {
        returnedQtyMap.set(
          ri.transactionItemId,
          (returnedQtyMap.get(ri.transactionItemId) || 0) + ri.quantity
        );
      }
    }

    // Validate requested return items
    const itemMap = new Map(transaction.items.map((i) => [i.id, i]));
    const validatedItems: Array<{
      transactionItem: (typeof transaction.items)[number];
      quantity: number;
      refundAmount: number;
    }> = [];
    let totalRefund = 0;

    for (const req of items) {
      const lineItem = itemMap.get(req.transactionItemId);
      if (!lineItem) {
        return NextResponse.json(
          { error: "Item transaksi tidak ditemukan" },
          { status: 400 }
        );
      }

      const qty = Number(req.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        return NextResponse.json(
          { error: `Jumlah retur tidak valid untuk ${lineItem.productName}` },
          { status: 400 }
        );
      }

      const alreadyReturned = returnedQtyMap.get(lineItem.id) || 0;
      const remaining = lineItem.quantity - alreadyReturned;
      if (qty > remaining) {
        return NextResponse.json(
          {
            error: `Jumlah retur ${lineItem.productName} melebihi sisa yang bisa diretur (${remaining} ${lineItem.unit})`,
          },
          { status: 400 }
        );
      }

      // Proportional refund: item.subtotal is for full quantity
      const unitPrice =
        lineItem.quantity > 0 ? lineItem.subtotal / lineItem.quantity : 0;
      const itemRefund = Math.round(unitPrice * qty);

      validatedItems.push({
        transactionItem: lineItem,
        quantity: qty,
        refundAmount: itemRefund,
      });
      totalRefund += itemRefund;

      // Mark this as returned for subsequent validation in the same request
      returnedQtyMap.set(lineItem.id, alreadyReturned + qty);
    }

    // Cap refund to the net unreturned transaction total
    const netRemaining = Math.max(
      0,
      transaction.total - transaction.refundAmount
    );
    if (totalRefund > netRemaining) {
      totalRefund = netRemaining;
    }

    const result = await db.$transaction(async (tx) => {
      // Generate return number based on today's count
      const today = new Date();
      const todayStart = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      );
      const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
      const todayCount = await tx.transactionReturn.count({
        where: {
          businessId,
          date: { gte: todayStart, lt: todayEnd },
        },
      });
      const returnNo = generateReturnNo(today, todayCount);

      // Create the return record with items
      const created = await tx.transactionReturn.create({
        data: {
          returnNo,
          date: today,
          transactionId: id,
          refundAmount: totalRefund,
          refundReason: refundReason?.trim() || null,
          refundedBy: refundedBy?.trim() || null,
          businessId,
          items: {
            create: validatedItems.map((vi) => ({
              transactionItemId: vi.transactionItem.id,
              productId: vi.transactionItem.productId,
              productName: vi.transactionItem.productName,
              quantity: vi.quantity,
              unit: vi.transactionItem.unit,
              refundAmount: vi.refundAmount,
              businessId,
            })),
          },
        },
        include: { items: true },
      });

      // Restore stock for each returned item
      for (const vi of validatedItems) {
        const product = await tx.product.findUnique({
          where: { id: vi.transactionItem.productId },
        });
        if (product && product.isTrackStock) {
          await tx.product.update({
            where: { id: product.id },
            data: { stock: { increment: vi.quantity } },
          });
        }
      }

      // Update transaction refund totals
      const newRefundTotal = transaction.refundAmount + totalRefund;
      await tx.transaction.update({
        where: { id },
        data: {
          refundAmount: newRefundTotal,
          refundedAt: today,
        },
      });

      // Reverse customer stats proportionally
      if (transaction.customerId && totalRefund > 0) {
        await tx.customer.update({
          where: { id: transaction.customerId },
          data: {
            totalSpent: { decrement: totalRefund },
            points: {
              decrement: Math.floor(totalRefund / 10000),
            },
          },
        });
      }

      return created;
    });

    await recordAudit({
      businessId,
      action: "return",
      entity: "transaction",
      entityId: id,
      description: `Retur ${result.returnNo} untuk ${transaction.invoiceNo}: refund ${totalRefund}`,
      metadata: {
        returnNo: result.returnNo,
        invoiceNo: transaction.invoiceNo,
        refundAmount: totalRefund,
        itemCount: validatedItems.length,
      },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    console.error("Create transaction return error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
