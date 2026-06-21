import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: Subscription analytics
export async function GET() {
  try {
    // Subscription stats
    const totalActive = await db.business.count({
      where: { subscriptionStatus: "active" },
    });
    const totalExpired = await db.business.count({
      where: { subscriptionStatus: "expired" },
    });
    const totalInactive = await db.business.count({
      where: { subscriptionStatus: "inactive" },
    });

    // Plan breakdown
    const planBreakdown = await db.business.groupBy({
      by: ["subscriptionPlan", "subscriptionStatus"],
      _count: { id: true },
    });

    // Businesses expiring soon (next 30 days)
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    const expiringSoon = await db.business.findMany({
      where: {
        subscriptionExpiry: {
          gte: new Date(),
          lte: thirtyDaysFromNow,
        },
        subscriptionStatus: "active",
      },
      select: {
        id: true,
        name: true,
        subscriptionPlan: true,
        subscriptionExpiry: true,
      },
      orderBy: { subscriptionExpiry: "asc" },
      take: 10,
    });

    // Revenue estimation (plan prices * active businesses)
    const plans = await db.subscriptionPlan.findMany();
    const planPriceMap: Record<string, number> = {};
    for (const p of plans) {
      planPriceMap[p.name] = p.price;
    }
    const activeByPlan = await db.business.groupBy({
      by: ["subscriptionPlan"],
      where: { subscriptionStatus: "active" },
      _count: { id: true },
    });
    let estimatedMonthlyRevenue = 0;
    for (const g of activeByPlan) {
      estimatedMonthlyRevenue += (planPriceMap[g.subscriptionPlan] || 0) * g._count.id;
    }

    return NextResponse.json({
      totalActive,
      totalExpired,
      totalInactive,
      planBreakdown,
      expiringSoon,
      estimatedMonthlyRevenue,
      plans,
    });
  } catch (error) {
    console.error("Admin subscriptions error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}