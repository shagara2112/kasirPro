import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET modifier groups for a product (or all for a business)
// ?businessId=...&productId=...
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const productId = searchParams.get("productId");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const where: Record<string, unknown> = { businessId };
    if (productId) where.productId = productId;

    const groups = await db.productModifierGroup.findMany({
      where,
      include: { options: { orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    });

    return NextResponse.json({ data: groups });
  } catch (error) {
    console.error("List modifier groups error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create a modifier group with options
// Body: { businessId, productId, name, required, multiple, options: [{name, priceDelta}] }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, productId, name, required, multiple, options } = body;

    if (!businessId || !productId || !name) {
      return NextResponse.json(
        { error: "businessId, productId, dan nama wajib diisi" },
        { status: 400 }
      );
    }

    const group = await db.productModifierGroup.create({
      data: {
        name,
        required: !!required,
        multiple: !!multiple,
        productId,
        businessId,
        options: {
          create: Array.isArray(options)
            ? options.map((o: { name: string; priceDelta?: number }) => ({
                name: o.name,
                priceDelta: Number(o.priceDelta) || 0,
              }))
            : [],
        },
      },
      include: { options: true },
    });

    return NextResponse.json(group, { status: 201 });
  } catch (error) {
    console.error("Create modifier group error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
