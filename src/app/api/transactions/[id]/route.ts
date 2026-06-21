import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";

// GET: Get single transaction with items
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
      include: {
        items: { include: { returnItems: true } },
        customer: true,
        outlet: true,
        voucher: true,
        returns: { include: { items: true }, orderBy: { date: "desc" } },
      },
    });

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    return NextResponse.json(transaction);
  } catch (error) {
    console.error("Get transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH: Edit or void a transaction
// Body: { action: "edit" | "void", ... }
//   - action "edit": { note?, paymentType?, paymentMethodName? }
//   - action "void": { } (voids transaction, restores stock)
//   - legacy: { status: "void" } is treated as void for backwards compat
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const action =
      body.action || (body.status === "void" ? "void" : "edit");

    if (!body.businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const transaction = await db.transaction.findFirst({
      where: { id, businessId: body.businessId },
      include: { items: true, returns: { include: { items: true } } },
    });

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    // ── VOID action ──
    if (action === "void") {
      if (transaction.status === "void") {
        return NextResponse.json(
          { error: "Transaksi sudah dibatalkan" },
          { status: 400 }
        );
      }

      const result = await db.$transaction(async (tx) => {
        // Compute already-returned quantities per item
        const returnedQtyMap = new Map<string, number>();
        for (const ret of transaction.returns) {
          for (const ri of ret.items) {
            returnedQtyMap.set(
              ri.transactionItemId,
              (returnedQtyMap.get(ri.transactionItemId) || 0) + ri.quantity
            );
          }
        }

        // Restore stock for the non-returned portion of each item
        for (const item of transaction.items) {
          const alreadyReturned = returnedQtyMap.get(item.id) || 0;
          const qtyToRestore = Math.max(0, item.quantity - alreadyReturned);
          const product = await tx.product.findUnique({
            where: { id: item.productId },
          });

          if (product && product.isTrackStock && qtyToRestore > 0) {
            await tx.product.update({
              where: { id: item.productId },
              data: { stock: { increment: qtyToRestore } },
            });
          }
        }

        // Reverse customer stats (only the net unreturned total)
        if (transaction.customerId) {
          const customer = await tx.customer.findUnique({
            where: { id: transaction.customerId },
          });
          if (customer) {
            const netTotal = Math.max(0, transaction.total - transaction.refundAmount);
            const pointsToDeduct = Math.floor(netTotal / 10000);
            await tx.customer.update({
              where: { id: transaction.customerId },
              data: {
                totalSpent: { decrement: netTotal },
                visitCount: { decrement: 1 },
                points: { decrement: Math.max(0, pointsToDeduct) },
              },
            });
          }
        }

        // Delete related DebtPayments if this is a credit transaction
        if (transaction.status === "credit") {
          await tx.debtPayment.deleteMany({
            where: {
              type: "receivable",
              transactionId: id,
            },
          });
        }

        const voided = await tx.transaction.update({
          where: { id },
          data: { status: "void" },
          include: {
            items: { include: { returnItems: true } },
            customer: true,
            outlet: true,
            voucher: true,
            returns: { include: { items: true }, orderBy: { date: "desc" } },
          },
        });

        return voided;
      });

      await recordAudit({
        businessId: result.businessId,
        action: "void",
        entity: "transaction",
        entityId: id,
        description: `Transaksi dibatalkan: ${transaction.invoiceNo}`,
        metadata: { invoiceNo: transaction.invoiceNo, previousStatus: transaction.status },
      });

      return NextResponse.json(result);
    }

    // ── EDIT action ──
    if (transaction.status === "void") {
      return NextResponse.json(
        { error: "Transaksi yang dibatalkan tidak dapat diedit" },
        { status: 400 }
      );
    }

    const data: Record<string, unknown> = {};

    if (typeof body.note === "string") {
      data.note = body.note.trim() || null;
    }

    if (typeof body.paymentType === "string" && body.paymentType.trim()) {
      data.paymentType = body.paymentType.trim();
    }

    if (body.paymentMethodName !== undefined) {
      data.paymentMethodName =
        typeof body.paymentMethodName === "string" && body.paymentMethodName.trim()
          ? body.paymentMethodName.trim()
          : null;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json(
        { error: "Tidak ada field yang diubah" },
        { status: 400 }
      );
    }

    const updated = await db.transaction.update({
      where: { id },
      data,
      include: {
        items: { include: { returnItems: true } },
        customer: true,
        outlet: true,
        voucher: true,
        returns: { include: { items: true }, orderBy: { date: "desc" } },
      },
    });

    await recordAudit({
      businessId: updated.businessId,
      action: "update",
      entity: "transaction",
      entityId: id,
      description: `Transaksi diubah: ${updated.invoiceNo}`,
      metadata: { invoiceNo: updated.invoiceNo, fields: Object.keys(data) },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Update transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
