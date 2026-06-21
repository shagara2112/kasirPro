import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";

// PATCH: Close a shift (settle cash drawer) or refresh live X-report numbers
// Body: { action: "close" | "refresh", countedCash?, note? }
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json().catch(() => ({}));
    const action = body.action || "close";

    if (!body.businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const shift = await db.shift.findFirst({ where: { id, businessId: body.businessId } });
    if (!shift) {
      return NextResponse.json({ error: "Shift tidak ditemukan" }, { status: 404 });
    }
    if (shift.status === "closed" && action !== "refresh") {
      return NextResponse.json({ error: "Shift sudah ditutup" }, { status: 400 });
    }

    // Compute sales within shift window
    const closedAt = action === "close" ? new Date() : null;
    const windowEnd = closedAt ?? new Date();

    const transactions = await db.transaction.findMany({
      where: {
        businessId: shift.businessId,
        date: { gte: shift.openedAt, lte: windowEnd },
        status: { in: ["completed", "credit"] },
      },
      select: {
        total: true,
        paidAmount: true,
        paymentType: true,
        status: true,
        refundAmount: true,
      },
    });

    const cashSales = transactions
      .filter((t) => t.paymentType?.toLowerCase() === "cash")
      .reduce((s, t) => s + Math.max(0, t.total - (t.refundAmount || 0)), 0);
    const nonCashSales = transactions
      .filter((t) => t.paymentType?.toLowerCase() !== "cash")
      .reduce((s, t) => s + Math.max(0, t.total - (t.refundAmount || 0)), 0);
    const refunds = transactions.reduce((s, t) => s + (t.refundAmount || 0), 0);
    const transactionCount = transactions.length;
    const expectedCash = shift.openingCash + cashSales;

    // Refresh (live X-report): return computed numbers without closing
    if (action === "refresh") {
      return NextResponse.json({
        ...shift,
        cashSales,
        nonCashSales,
        refunds,
        transactionCount,
        expectedCash,
        grossSales: cashSales + nonCashSales,
      });
    }

    // Close shift
    const countedCash = Number(body.countedCash) || 0;
    const difference = countedCash - expectedCash;

    const closed = await db.shift.update({
      where: { id },
      data: {
        status: "closed",
        closedAt,
        cashSales,
        nonCashSales,
        refunds,
        transactionCount,
        expectedCash,
        countedCash,
        difference,
        note: body.note ?? null,
      },
    });

    await recordAudit({
      businessId: shift.businessId,
      action: "shift_close",
      entity: "shift",
      entityId: id,
      description: `Shift ditutup oleh ${shift.employeeName}. Kas: expected ${expectedCash}, dihitung ${countedCash}, selisih ${difference}`,
      metadata: {
        expectedCash,
        countedCash,
        difference,
        cashSales,
        nonCashSales,
        transactionCount,
      },
      userName: shift.employeeName,
    });

    return NextResponse.json(closed);
  } catch (error) {
    console.error("Close shift error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
