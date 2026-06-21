import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

function generateSKU(name: string): string {
  const prefix = name
    .substring(0, 3)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "X");
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0");
  return `${prefix}-${random}`;
}

// GET: List products
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const search = searchParams.get("search");
    const categoryId = searchParams.get("categoryId");
    const isActive = searchParams.get("isActive");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const where: Record<string, unknown> = { businessId };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
        { barcode: { contains: search } },
      ];
    }

    if (categoryId) {
      where.categoryId = categoryId;
    }

    if (isActive !== null && isActive !== undefined && isActive !== "") {
      where.isActive = isActive === "true";
    }

    const products = await db.product.findMany({
      where,
      include: { category: true, outlet: true },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error("List products error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create product
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, name, sku, barcode, description, buyPrice, sellPrice, stock, minStock, unit, image, categoryId, outletId, isTrackStock, expiryDate } = body;

    if (!businessId || !name) {
      return NextResponse.json({ error: "businessId and name are required" }, { status: 400 });
    }

    // Check maxProducts limit
    const business = await db.business.findUnique({ where: { id: businessId } });
    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 400 });
    }

    const currentProductCount = await db.product.count({
      where: { businessId, isActive: true },
    });

    if (currentProductCount >= business.maxProducts) {
      return NextResponse.json(
        { error: `Product limit reached (${business.maxProducts}). Upgrade your plan.` },
        { status: 400 }
      );
    }

    // Generate SKU if not provided
    const finalSku = sku || generateSKU(name);

    const product = await db.product.create({
      data: {
        businessId,
        name,
        sku: finalSku,
        barcode: barcode || null,
        description: description || null,
        buyPrice: buyPrice || 0,
        sellPrice: sellPrice || 0,
        stock: stock || 0,
        minStock: minStock || 5,
        unit: unit || "pcs",
        image: image || null,
        isActive: true,
        isTrackStock: isTrackStock !== undefined ? isTrackStock : true,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
        categoryId: categoryId || null,
        outletId: outletId || null,
      },
      include: { category: true, outlet: true },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update product
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, businessId, ...data } = body;

    if (!id || !businessId) {
      return NextResponse.json({ error: "Product id and businessId are required" }, { status: 400 });
    }

    // Verify ownership before update; drop businessId to prevent cross-tenant reassignment
    const existing = await db.product.findFirst({ where: { id, businessId }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const product = await db.product.update({
      where: { id },
      data: {
        name: data.name,
        sku: data.sku,
        barcode: data.barcode,
        description: data.description,
        buyPrice: data.buyPrice,
        sellPrice: data.sellPrice,
        stock: data.stock,
        minStock: data.minStock,
        unit: data.unit,
        image: data.image,
        isActive: data.isActive,
        isTrackStock: data.isTrackStock,
        expiryDate: data.expiryDate === undefined ? undefined : (data.expiryDate ? new Date(data.expiryDate) : null),
        categoryId: data.categoryId,
        outletId: data.outletId,
      },
      include: { category: true, outlet: true },
    });

    return NextResponse.json(product);
  } catch (error) {
    console.error("Update product error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Soft delete product
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const businessId = searchParams.get("businessId");

    if (!id || !businessId) {
      return NextResponse.json({ error: "Product id and businessId are required" }, { status: 400 });
    }

    // Verify ownership before soft-delete
    const existing = await db.product.findFirst({ where: { id, businessId }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const product = await db.product.update({
      where: { id },
      data: { isActive: false },
    });

    return NextResponse.json(product);
  } catch (error) {
    console.error("Delete product error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}