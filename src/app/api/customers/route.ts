import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List customers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const search = searchParams.get("search");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const where: Record<string, unknown> = { businessId };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } },
      ];
    }

    const customers = await db.customer.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(customers);
  } catch (error) {
    console.error("List customers error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create customer
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, name, phone, email, address } = body;

    if (!businessId || !name) {
      return NextResponse.json({ error: "businessId and name are required" }, { status: 400 });
    }

    // Check for unique phone
    if (phone) {
      const existingPhone = await db.customer.findUnique({ where: { phone } });
      if (existingPhone) {
        return NextResponse.json({ error: "Phone number already registered" }, { status: 400 });
      }
    }

    const customer = await db.customer.create({
      data: {
        businessId,
        name,
        phone: phone || null,
        email: email || null,
        address: address || null,
        points: 0,
        totalSpent: 0,
        visitCount: 0,
      },
    });

    return NextResponse.json(customer, { status: 201 });
  } catch (error) {
    console.error("Create customer error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update customer
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json({ error: "Customer id is required" }, { status: 400 });
    }

    const customer = await db.customer.update({
      where: { id },
      data: {
        name: data.name,
        phone: data.phone,
        email: data.email,
        address: data.address,
      },
    });

    return NextResponse.json(customer);
  } catch (error) {
    console.error("Update customer error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Delete customer
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Customer id is required" }, { status: 400 });
    }

    await db.customer.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete customer error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}