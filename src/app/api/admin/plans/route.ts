import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List all subscription plans
export async function GET() {
  try {
    const plans = await db.subscriptionPlan.findMany({
      orderBy: { sortOrder: "asc" },
    });
    return NextResponse.json(plans);
  } catch (error) {
    console.error("Admin plans list error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create a new plan
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, displayName, price, maxProducts, maxEmployees, maxOutlets, features, isActive, sortOrder } = body;

    if (!name || !displayName) {
      return NextResponse.json({ error: "Name and displayName are required" }, { status: 400 });
    }

    const plan = await db.subscriptionPlan.create({
      data: {
        name,
        displayName,
        price: parseFloat(price) || 0,
        maxProducts: parseInt(maxProducts) || 50,
        maxEmployees: parseInt(maxEmployees) || 3,
        maxOutlets: parseInt(maxOutlets) || 1,
        features: features ? JSON.stringify(features) : "[]",
        isActive: isActive !== false,
        sortOrder: parseInt(sortOrder) || 0,
      },
    });

    return NextResponse.json(plan, { status: 201 });
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2002") {
      return NextResponse.json({ error: "Plan name already exists" }, { status: 400 });
    }
    console.error("Admin plan create error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update a plan
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, displayName, price, maxProducts, maxEmployees, maxOutlets, features, isActive, sortOrder } = body;

    if (!id) {
      return NextResponse.json({ error: "Plan ID is required" }, { status: 400 });
    }

    const data: Record<string, unknown> = {};
    if (displayName !== undefined) data.displayName = displayName;
    if (price !== undefined) data.price = parseFloat(price) || 0;
    if (maxProducts !== undefined) data.maxProducts = parseInt(maxProducts) || 50;
    if (maxEmployees !== undefined) data.maxEmployees = parseInt(maxEmployees) || 3;
    if (maxOutlets !== undefined) data.maxOutlets = parseInt(maxOutlets) || 1;
    if (features !== undefined) data.features = JSON.stringify(features);
    if (isActive !== undefined) data.isActive = isActive;
    if (sortOrder !== undefined) data.sortOrder = parseInt(sortOrder) || 0;

    const plan = await db.subscriptionPlan.update({
      where: { id },
      data,
    });

    return NextResponse.json(plan);
  } catch (error) {
    console.error("Admin plan update error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Delete a plan
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Plan ID is required" }, { status: 400 });
    }

    // Check if any business uses this plan
    const businessesUsingPlan = await db.business.count({
      where: { subscriptionPlan: id },
    });

    if (businessesUsingPlan > 0) {
      return NextResponse.json(
        { error: `Cannot delete: ${businessesUsingPlan} business(es) are using this plan` },
        { status: 400 }
      );
    }

    await db.subscriptionPlan.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Admin plan delete error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}