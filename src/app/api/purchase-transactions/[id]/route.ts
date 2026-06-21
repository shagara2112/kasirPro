import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: Get single purchase transaction with items and supplier
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const transaction = await db.purchaseTransaction.findUnique({
      where: { id },
      include: {
        items: true,
        supplier: true,
      },
    });

    if (!transaction) {
      return NextResponse.json(
        { error: "Purchase transaction not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(transaction);
  } catch (error) {
    console.error("Get purchase transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH: Cancel purchase transaction
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const transaction = await db.purchaseTransaction.findUnique({
      where: { id },
      include: { items: true },
    });

    if (!transaction) {
      return NextResponse.json(
        { error: "Purchase transaction not found" },
        { status: 404 }
      );
    }

    if (transaction.status === "cancelled") {
      return NextResponse.json(
        { error: "Transaction already cancelled" },
        { status: 400 }
      );
    }

    const result = await db.$transaction(async (tx) => {
      // If status was "received", reverse stock increment (decrement)
      if (transaction.status === "received") {
        for (const item of transaction.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }

      // Set status to "cancelled"
      const cancelled = await tx.purchaseTransaction.update({
        where: { id },
        data: { status: "cancelled" },
        include: {
          items: true,
          supplier: true,
        },
      });

      return cancelled;
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Cancel purchase transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Delete purchase transaction and its items
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const transaction = await db.purchaseTransaction.findUnique({
      where: { id },
    });

    if (!transaction) {
      return NextResponse.json(
        { error: "Purchase transaction not found" },
        { status: 404 }
      );
    }

    await db.purchaseTransaction.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Purchase transaction deleted" });
  } catch (error) {
    console.error("Delete purchase transaction error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}