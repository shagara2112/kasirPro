import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: Stock summary
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const lowStock = searchParams.get("lowStock");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const where: Record<string, unknown> = { businessId, isActive: true, isTrackStock: true };

    if (lowStock === "true") {
      // Get products where stock <= minStock, then filter in memory
      // SQLite doesn't support column comparison in where easily
      const products = await db.product.findMany({
        where,
        include: { category: true, outlet: true },
        orderBy: { stock: "asc" },
      });

      const filtered = products.filter((p) => p.stock <= p.minStock);
      return NextResponse.json(filtered);
    }

    const products = await db.product.findMany({
      where,
      include: { category: true, outlet: true },
      orderBy: { name: "asc" },
    });

    // Calculate summary stats
    const totalItems = products.reduce((sum, p) => sum + p.stock, 0);
    const totalValue = products.reduce((sum, p) => sum + p.stock * p.buyPrice, 0);
    const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
    const outOfStockCount = products.filter((p) => p.stock <= 0).length;

    return NextResponse.json({
      products,
      summary: {
        totalProducts: products.length,
        totalItems,
        totalValue,
        lowStockCount,
        outOfStockCount,
      },
    });
  } catch (error) {
    console.error("Inventory error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create stock adjustment
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, type, note, items } = body;

    if (!businessId || !type || !items || !items.length) {
      return NextResponse.json({ error: "businessId, type, and items are required" }, { status: 400 });
    }

    if (!["in", "out", "adjustment"].includes(type)) {
      return NextResponse.json({ error: "type must be 'in', 'out', or 'adjustment'" }, { status: 400 });
    }

    const result = await db.$transaction(async (tx) => {
      // Create adjustment header
      const adjustment = await tx.stockAdjustment.create({
        data: {
          businessId,
          type,
          note: note || null,
          items: {
            create: items.map((item: { productId: string; productName: string; quantity: number; note?: string }) => ({
              productId: item.productId,
              productName: item.productName,
              quantity: item.quantity,
              note: item.note || null,
              businessId,
            })),
          },
        },
        include: { items: true },
      });

      // Update product stock based on adjustment type
      for (const item of items) {
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new Error(`Product ${item.productId} not found`);
        }

        let newStock: number;

        switch (type) {
          case "in":
            newStock = product.stock + item.quantity;
            break;
          case "out":
            if (product.stock < item.quantity) {
              throw new Error(`Insufficient stock for ${product.name}`);
            }
            newStock = product.stock - item.quantity;
            break;
          case "adjustment":
            newStock = item.quantity; // Set to exact quantity
            break;
          default:
            newStock = product.stock;
        }

        await tx.product.update({
          where: { id: item.productId },
          data: { stock: newStock },
        });
      }

      return adjustment;
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    console.error("Stock adjustment error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message.includes("not found") || message.includes("Insufficient") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}