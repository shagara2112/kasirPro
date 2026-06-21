import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List debt payments
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const type = searchParams.get("type");

    if (!businessId) {
      return NextResponse.json(
        { error: "businessId is required" },
        { status: 400 }
      );
    }

    const where: Record<string, unknown> = { businessId };

    if (type === "receivable" || type === "payable") {
      where.type = type;
    }

    const debtPayments = await db.debtPayment.findMany({
      where,
      include: {
        transaction: {
          include: {
            customer: true,
          },
        },
        purchaseTransaction: {
          include: {
            supplier: true,
          },
        },
      },
      orderBy: { date: "desc" },
    });

    return NextResponse.json(debtPayments);
  } catch (error) {
    console.error("List debt payments error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST: Create a debt payment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessId,
      type,
      amount,
      paymentType,
      paymentMethodName,
      note,
      transactionId,
      purchaseTransactionId,
    } = body;

    if (!businessId || !type || !amount || !paymentType) {
      return NextResponse.json(
        { error: "businessId, type, amount, and paymentType are required" },
        { status: 400 }
      );
    }

    if (type !== "receivable" && type !== "payable") {
      return NextResponse.json(
        { error: "type must be 'receivable' or 'payable'" },
        { status: 400 }
      );
    }

    if (typeof amount !== "number" || amount <= 0) {
      return NextResponse.json(
        { error: "amount must be a positive number" },
        { status: 400 }
      );
    }

    if (type === "receivable" && !transactionId) {
      return NextResponse.json(
        { error: "transactionId is required for receivable payments" },
        { status: 400 }
      );
    }

    if (type === "payable" && !purchaseTransactionId) {
      return NextResponse.json(
        { error: "purchaseTransactionId is required for payable payments" },
        { status: 400 }
      );
    }

    const result = await db.$transaction(async (tx) => {
      const debtPayment = await tx.debtPayment.create({
        data: {
          businessId,
          type,
          amount,
          paymentType,
          paymentMethodName: paymentMethodName || null,
          note: note || null,
          transactionId: type === "receivable" ? transactionId : null,
          purchaseTransactionId:
            type === "payable" ? purchaseTransactionId : null,
        },
        include: {
          transaction: {
            include: { customer: true },
          },
          purchaseTransaction: {
            include: { supplier: true },
          },
        },
      });

      if (type === "receivable") {
        const transaction = await tx.transaction.findUnique({
          where: { id: transactionId },
        });

        if (!transaction) {
          throw new Error("Transaction not found");
        }

        if (transaction.status !== "credit") {
          throw new Error("Transaction is not in credit status");
        }

        const updatedPaidAmount = (transaction.paidAmount ?? 0) + amount;

        await tx.transaction.update({
          where: { id: transactionId },
          data: {
            paidAmount: updatedPaidAmount,
            ...(updatedPaidAmount >= transaction.total
              ? { status: "completed" }
              : {}),
          },
        });
      }

      if (type === "payable") {
        const purchaseTransaction = await tx.purchaseTransaction.findUnique({
          where: { id: purchaseTransactionId },
        });

        if (!purchaseTransaction) {
          throw new Error("Purchase transaction not found");
        }

        if (!purchaseTransaction.isCredit || purchaseTransaction.status !== "received") {
          throw new Error(
            "Purchase transaction must be credit-based and in received status"
          );
        }

        const updatedPaidAmount = (purchaseTransaction.paidAmount ?? 0) + amount;

        await tx.purchaseTransaction.update({
          where: { id: purchaseTransactionId },
          data: {
            paidAmount: updatedPaidAmount,
            ...(updatedPaidAmount >= purchaseTransaction.total
              ? { isCredit: false }
              : {}),
          },
        });
      }

      return debtPayment;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    console.error("Create debt payment error:", error);
    const message =
      error instanceof Error ? error.message : "Internal server error";
    const status =
      message.includes("not found") ||
      message.includes("required") ||
      message.includes("must be")
        ? 400
        : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
