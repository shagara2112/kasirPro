import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";

// GET: List tables
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const area = searchParams.get("area");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const where: Record<string, unknown> = { businessId, isActive: true };
    if (area) where.area = area;

    const tables = await db.restaurantTable.findMany({
      where,
      orderBy: [{ area: "asc" }, { name: "asc" }],
    });

    return NextResponse.json({ data: tables });
  } catch (error) {
    console.error("List tables error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create a table
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, name, capacity, area } = body;

    if (!businessId || !name) {
      return NextResponse.json({ error: "businessId dan nama meja wajib diisi" }, { status: 400 });
    }

    const table = await db.restaurantTable.create({
      data: {
        name,
        capacity: Number(capacity) || 4,
        area: area || null,
        status: "available",
        businessId,
      },
    });

    await recordAudit({
      businessId,
      action: "create",
      entity: "table",
      entityId: table.id,
      description: `Meja dibuat: ${name}`,
      metadata: { name, capacity: table.capacity, area },
    });

    return NextResponse.json(table, { status: 201 });
  } catch (error) {
    console.error("Create table error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update a table (status, name, capacity)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, businessId, name, capacity, area, status } = body;

    if (!id || !businessId) {
      return NextResponse.json({ error: "id dan businessId wajib diisi" }, { status: 400 });
    }

    // Verify ownership before update
    const existing = await db.restaurantTable.findFirst({ where: { id, businessId }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Meja tidak ditemukan" }, { status: 404 });
    }

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name;
    if (capacity !== undefined) data.capacity = Number(capacity) || 4;
    if (area !== undefined) data.area = area || null;
    if (status !== undefined) data.status = status;

    const table = await db.restaurantTable.update({ where: { id }, data });
    return NextResponse.json(table);
  } catch (error) {
    console.error("Update table error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Soft-delete (deactivate) a table
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const businessId = searchParams.get("businessId");

    if (!id || !businessId) {
      return NextResponse.json({ error: "id dan businessId wajib diisi" }, { status: 400 });
    }

    // Verify ownership before soft-delete
    const existing = await db.restaurantTable.findFirst({ where: { id, businessId }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Meja tidak ditemukan" }, { status: 404 });
    }

    const table = await db.restaurantTable.update({
      where: { id },
      data: { isActive: false },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete table error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
