import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const totalBusinesses = await db.business.count();
    const activeBusinesses = await db.business.count({
      where: { subscriptionStatus: "active" },
    });
    const totalUsers = await db.user.count({
      where: { role: { not: "superadmin" } },
    });
    const totalTransactions = await db.transaction.count();

    // Total revenue from all transactions
    const revenueAgg = await db.transaction.aggregate({
      _sum: { total: true },
      where: { status: "completed" },
    });
    const totalRevenue = revenueAgg._sum.total || 0;

    // Plan distribution
    const planGroups = await db.business.groupBy({
      by: ["subscriptionPlan"],
      _count: { id: true },
    });
    const planDistribution = planGroups.map((g) => ({
      plan: g.subscriptionPlan,
      count: g._count.id,
    }));

    // Recent businesses (last 5)
    const recentBusinesses = await db.business.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        _count: {
          select: { users: true, products: true, transactions: true, customers: true },
        },
      },
    });

    // Monthly growth (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const monthlyBiz = await db.business.groupBy({
      by: ["createdAt"],
      where: { createdAt: { gte: sixMonthsAgo } },
      _count: { id: true },
    });

    // Group by month
    const monthMap = new Map<string, number>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthMap.set(key, 0);
    }
    for (const b of monthlyBiz) {
      const key = `${b.createdAt.getFullYear()}-${String(b.createdAt.getMonth() + 1).padStart(2, "0")}`;
      monthMap.set(key, (monthMap.get(key) || 0) + b._count.id);
    }
    const monthlyGrowth = Array.from(monthMap.entries()).map(([month, businesses]) => ({
      month,
      businesses,
    }));

    return NextResponse.json({
      totalBusinesses,
      activeBusinesses,
      totalUsers,
      totalTransactions,
      totalRevenue,
      planDistribution,
      recentBusinesses,
      monthlyGrowth,
    });
  } catch (error) {
    console.error("Admin dashboard error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}