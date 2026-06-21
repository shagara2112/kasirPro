import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";

function generateTransferNo(date: Date, count: number): string {
  const yyyymmdd = date.toISOString().slice(0, 10).replace(/-/g, "");
  const nnn = (count + 1).toString().padStart(3, "0");
  return `TRF-${yyyymmdd}-${nnn}`;
}

// GET: List stock transfers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const limit = parseInt(searchParams.get("limit") || "50");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const transfers = await db.stockTransfer.findMany({
      where: { businessId },
      include: { items: true },
      orderBy: { date: "desc" },
      take: Math.min(limit, 200),
    });

    return NextResponse.json({ data: transfers });
  } catch (error) {
    console.error("List stock transfers error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create a stock transfer
// Body: { businessId, fromOutletId?, toOutletId?, note?, items: [{productId, quantity}] }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, fromOutletId, toOutletId, note, items } = body;

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Pilih minimal satu produk untuk ditransfer" }, { status: 400 });
    }

    const result = await db.$transaction(async (tx) => {
      const today = new Date();
      const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
      const todayCount = await tx.stockTransfer.count({
        where: { businessId, date: { gte: todayStart, lt: todayEnd } },
      });
      const transferNo = generateTransferNo(today, todayCount);

      // Validate items + decrement source stock
      const validatedItems: Array<{
        productId: string;
        productName: string;
        quantity: number;
        unit: string;
      }> = [];

      for (const it of items) {
        const qty = Number(it.quantity);
        if (!Number.isFinite(qty) || qty <= 0) {
          throw new Error("Jumlah transfer tidak valid");
        }
        // Scope product to this business to prevent cross-tenant stock manipulation
        const product = await tx.product.findFirst({ where: { id: it.productId, businessId } });
        if (!product) throw new Error(`Produk tidak ditemukan`);
        if (product.businessId !== businessId) throw new Error(`Produk tidak ditemukan`);
        if (product.isTrackStock && product.stock < qty) {
          throw new Error(`Stok ${product.name} tidak cukup (tersedia ${product.stock} ${product.unit})`);
        }

        // NOTE: stock is a single global field (not per-outlet), so an inter-outlet
        // transfer here represents a stock outflow/damage and correctly decrements.
        if (product.isTrackStock) {
          await tx.product.update({
            where: { id: product.id },
            data: { stock: { decrement: qty } },
          });
        }

        validatedItems.push({
          productId: product.id,
          productName: product.name,
          quantity: qty,
          unit: product.unit,
        });
      }

      // Create transfer record
      const transfer = await tx.stockTransfer.create({
        data: {
          transferNo,
          date: today,
          fromOutletId: fromOutletId || null,
          toOutletId: toOutletId || null,
          status: "completed",
          note: note || null,
          businessId,
          items: {
            create: validatedItems.map((vi) => ({
              productId: vi.productId,
              productName: vi.productName,
              quantity: vi.quantity,
              unit: vi.unit,
              businessId,
            })),
          },
        },
        include: { items: true },
      });

      return transfer;
    });

    await recordAudit({
      businessId,
      action: "stock_transfer",
      entity: "stock",
      entityId: result.id,
      description: `Transfer stok ${result.transferNo}: ${result.items.length} item`,
      metadata: { transferNo: result.transferNo, itemCount: result.items.length },
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error: unknown) {
    console.error("Create stock transfer error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    const status = message.includes("tidak cukup") || message.includes("tidak valid") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
