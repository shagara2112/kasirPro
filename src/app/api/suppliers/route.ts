import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List suppliers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const search = searchParams.get("search");
    const limit = Number(searchParams.get("limit")) || 50;

    if (!businessId) {
      return NextResponse.json(
        { error: "businessId is required" },
        { status: 400 }
      );
    }

    const where: Record<string, unknown> = { businessId };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const suppliers = await db.supplier.findMany({
      where,
      include: {
        _count: { select: { purchaseTransactions: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return NextResponse.json(suppliers);
  } catch (error) {
    console.error("List suppliers error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST: Create supplier
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, name, phone, email, address, note } = body;

    if (!businessId || !name) {
      return NextResponse.json(
        { error: "businessId and name are required" },
        { status: 400 }
      );
    }

    const supplier = await db.supplier.create({
      data: {
        businessId,
        name,
        phone: phone || null,
        email: email || null,
        address: address || null,
        note: note || null,
      },
    });

    return NextResponse.json(supplier, { status: 201 });
  } catch (error) {
    console.error("Create supplier error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT: Update supplier
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Supplier id is required" },
        { status: 400 }
      );
    }

    const supplier = await db.supplier.update({
      where: { id },
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email,
        address: data.address,
        note: data.note,
        isActive: data.isActive,
      },
    });

    return NextResponse.json(supplier);
  } catch (error) {
    console.error("Update supplier error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE: Delete supplier
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Supplier id is required" },
        { status: 400 }
      );
    }

    await db.supplier.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete supplier error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
