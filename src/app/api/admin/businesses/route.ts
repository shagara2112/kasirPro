import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List all businesses with filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const plan = searchParams.get("plan") || "";
    const status = searchParams.get("status") || "";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { slug: { contains: search } },
      ];
    }
    if (plan) where.subscriptionPlan = plan;
    if (status) where.subscriptionStatus = status;

    const [businesses, total] = await Promise.all([
      db.business.findMany({
        where,
        include: {
          _count: {
            select: { users: true, products: true, transactions: true, customers: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      db.business.count({ where }),
    ]);

    return NextResponse.json({ businesses, total, page, limit });
  } catch (error) {
    console.error("Admin businesses list error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update a business (plan, status, limits)
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, subscriptionPlan, subscriptionStatus, subscriptionExpiry, maxProducts, maxEmployees, maxOutlets } = body;

    if (!id) {
      return NextResponse.json({ error: "Business ID is required" }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (subscriptionPlan !== undefined) data.subscriptionPlan = subscriptionPlan;
    if (subscriptionStatus !== undefined) data.subscriptionStatus = subscriptionStatus;
    if (subscriptionExpiry !== undefined) {
      data.subscriptionExpiry = subscriptionExpiry ? new Date(subscriptionExpiry) : null;
    }
    if (maxProducts !== undefined) data.maxProducts = maxProducts;
    if (maxEmployees !== undefined) data.maxEmployees = maxEmployees;
    if (maxOutlets !== undefined) data.maxOutlets = maxOutlets;

    const business = await db.business.update({
      where: { id },
      data,
    });

    return NextResponse.json(business);
  } catch (error) {
    console.error("Admin business update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Delete a business and all its data
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Business ID is required" }, { status: 400 });
    }

    await db.business.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin business delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}