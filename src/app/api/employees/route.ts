import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List employees
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const employees = await db.employee.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(employees);
  } catch (error) {
    console.error("List employees error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create employee
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, name, email, phone, pin, role } = body;

    if (!businessId || !name || !pin) {
      return NextResponse.json({ error: "businessId, name, and pin are required" }, { status: 400 });
    }

    // Check maxEmployees limit
    const business = await db.business.findUnique({ where: { id: businessId } });
    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 400 });
    }

    const currentEmployeeCount = await db.employee.count({
      where: { businessId, isActive: true },
    });

    if (currentEmployeeCount >= business.maxEmployees) {
      return NextResponse.json(
        { error: `Employee limit reached (${business.maxEmployees}). Upgrade your plan.` },
        { status: 400 }
      );
    }

    // Encode PIN as base64
    const encodedPin = Buffer.from(pin).toString("base64");

    const employee = await db.employee.create({
      data: {
        businessId,
        name,
        email: email || null,
        phone: phone || null,
        pin: encodedPin,
        role: role || "cashier",
        isActive: true,
      },
    });

    return NextResponse.json(employee, { status: 201 });
  } catch (error) {
    console.error("Create employee error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update employee
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...data } = body;

    if (!id) {
      return NextResponse.json({ error: "Employee id is required" }, { status: 400 });
    }

    const updateData: Record<string, unknown> = {
      name: data.name,
      email: data.email,
      phone: data.phone,
      role: data.role,
      isActive: data.isActive,
    };

    if (data.pin) {
      updateData.pin = Buffer.from(data.pin).toString("base64");
    }

    const employee = await db.employee.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json(employee);
  } catch (error) {
    console.error("Update employee error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Soft delete employee
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Employee id is required" }, { status: 400 });
    }

    const employee = await db.employee.update({
      where: { id },
      data: { isActive: false },
    });

    return NextResponse.json(employee);
  } catch (error) {
    console.error("Delete employee error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}