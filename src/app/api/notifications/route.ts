import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List notifications + auto-generate fresh ones based on current state
// ?businessId=...&generate=true (default true) -> scans low stock, debt due, voucher expiring
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const generate = searchParams.get("generate") !== "false";
    const limit = parseInt(searchParams.get("limit") || "50");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    if (generate) {
      await generateNotifications(businessId);
    }

    const notifications = await db.notification.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
      take: Math.min(limit, 100),
    });

    const unreadCount = await db.notification.count({
      where: { businessId, isRead: false },
    });

    return NextResponse.json({ data: notifications, unreadCount });
  } catch (error) {
    console.error("List notifications error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// Scan business state and create notifications (idempotent via type+title dedupe)
async function generateNotifications(businessId: string): Promise<void> {
  const now = new Date();
  const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  // 1. Low stock products
  const lowStock = await db.product.findMany({
    where: { businessId, isActive: true, isTrackStock: true, stock: { lte: db.product.fields.minStock } },
    take: 20,
  });
  for (const p of lowStock) {
    const title = p.stock <= 0 ? `Stok habis: ${p.name}` : `Stok rendah: ${p.name}`;
    const severity = p.stock <= 0 ? "critical" : "warning";
    await upsertNotification(businessId, "low_stock", title, `Sisa stok ${p.stock} ${p.unit} (min ${p.minStock}). Segera restok.`, "inventory", severity);
  }

  // 2. Expiring soon products
  const expiring = await db.product.findMany({
    where: {
      businessId,
      isActive: true,
      isTrackStock: true,
      stock: { gt: 0 },
      expiryDate: { gte: now, lte: in30Days },
    },
    take: 20,
  });
  for (const p of expiring) {
    const days = Math.ceil((new Date(p.expiryDate!).getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
    const severity = days <= 7 ? "critical" : "warning";
    await upsertNotification(businessId, "expiry", `Akan kadaluarsa: ${p.name}`, `${p.name} kadaluarsa dalam ${days} hari.`, "inventory", severity);
  }

  // 3. Debt due (receivable) within 7 days
  const dueReceivables = await db.transaction.findMany({
    where: { businessId, status: "credit", date: { lte: in7Days } },
    include: { customer: true },
    take: 10,
  });
  for (const t of dueReceivables) {
    const remaining = Math.max(0, t.total - (t.refundAmount || 0));
    await upsertNotification(
      businessId,
      "debt_due",
      `Piutang jatuh tempo: ${t.invoiceNo}`,
      `Piutang ${formatRp(remaining)} dari ${t.customer?.name ?? "Umum"} perlu ditagih.`,
      "debts",
      "warning"
    );
  }

  // 4. Vouchers expiring within 7 days
  const expiringVouchers = await db.voucher.findMany({
    where: { businessId, isActive: true, validUntil: { gte: now, lte: in7Days } },
    take: 10,
  });
  for (const v of expiringVouchers) {
    await upsertNotification(businessId, "voucher_expiring", `Voucher akan berakhir: ${v.code}`, `Voucher "${v.name}" berakhir dalam beberapa hari.`, "vouchers", "warning");
  }
}

async function upsertNotification(
  businessId: string,
  type: string,
  title: string,
  message: string,
  link: string,
  severity: string
): Promise<void> {
  // Dedupe by businessId + type + title within last 24h; keep it read=false
  const existing = await db.notification.findFirst({
    where: { businessId, type, title, createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
  });
  if (existing) {
    // Refresh message in case values changed
    if (existing.message !== message) {
      await db.notification.update({ where: { id: existing.id }, data: { message } });
    }
    return;
  }
  await db.notification.create({
    data: { businessId, type, title, message, link, severity },
  });
}

function formatRp(n: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(n))}`;
}

// PATCH: Mark all (or one) as read
// Body: { id?, all?: true }
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, id, all } = body;

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    if (all) {
      await db.notification.updateMany({
        where: { businessId, isRead: false },
        data: { isRead: true },
      });
    } else if (id) {
      // Scope by businessId to prevent cross-tenant marking
      const result = await db.notification.updateMany({
        where: { id, businessId },
        data: { isRead: true },
      });
      if (result.count === 0) {
        return NextResponse.json({ error: "Notification not found" }, { status: 404 });
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Mark notifications read error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
