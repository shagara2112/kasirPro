import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List payment methods
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const paymentMethods = await db.paymentMethod.findMany({
      where: { businessId },
      orderBy: { createdAt: "asc" },
    });

    return NextResponse.json(paymentMethods);
  } catch (error) {
    console.error("List payment methods error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create payment method
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, name, type } = body;

    if (!businessId || !name) {
      return NextResponse.json({ error: "businessId and name are required" }, { status: 400 });
    }

    const paymentMethod = await db.paymentMethod.create({
      data: {
        businessId,
        name,
        type: type || "cash",
        isActive: true,
      },
    });

    return NextResponse.json(paymentMethod, { status: 201 });
  } catch (error) {
    console.error("Create payment method error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Toggle active status
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: "Payment method id is required" }, { status: 400 });
    }

    // If isActive is not provided, toggle it
    let newStatus = isActive;
    if (newStatus === undefined) {
      const current = await db.paymentMethod.findUnique({ where: { id } });
      if (!current) {
        return NextResponse.json({ error: "Payment method not found" }, { status: 404 });
      }
      newStatus = !current.isActive;
    }

    const paymentMethod = await db.paymentMethod.update({
      where: { id },
      data: { isActive: newStatus },
    });

    return NextResponse.json(paymentMethod);
  } catch (error) {
    console.error("Update payment method error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Delete payment method
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Payment method id is required" }, { status: 400 });
    }

    await db.paymentMethod.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete payment method error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}