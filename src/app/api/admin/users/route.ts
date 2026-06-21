import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List all users (with optional business filter)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const role = searchParams.get("role") || "";
    const businessId = searchParams.get("businessId") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
      ];
    }
    if (role) where.role = role;
    if (businessId) where.businessId = businessId;

    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        include: {
          business: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.user.count({ where }),
    ]);

    // Remove password from response
    const safeUsers = users.map(({ password: _, ...u }) => u);

    return NextResponse.json({ users: safeUsers, total, page, limit });
  } catch (error) {
    console.error("Admin users list error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update a user (role, deactivate, reset password)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, role, newPassword } = body;

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (role) data.role = role;
    if (newPassword) {
      data.password = Buffer.from(newPassword).toString("base64");
    }

    const user = await db.user.update({
      where: { id },
      data,
      include: { business: { select: { id: true, name: true } } },
    });

    const { password: _, ...safeUser } = user;
    return NextResponse.json(safeUser);
  } catch (error) {
    console.error("Admin user update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Delete a user
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 });
    }

    await db.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin user delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}