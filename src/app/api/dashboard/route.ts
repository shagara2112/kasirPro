import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: Dashboard stats
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);

    // Month start
    const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

    // Run all queries in parallel
    const [
      todayTransactions,
      todaySalesResult,
      todayProfitResult,
      totalProducts,
      lowStockProducts,
      totalCustomers,
      recentTransactions,
      last7DaysTransactions,
      monthTransactions,
      todayPaymentBreakdown,
      todayPurchases,
      todayPurchaseTotalResult,
      creditTransactions,
      creditPurchaseTransactions,
    ] = await Promise.all([
      // Count today's completed transactions
      db.transaction.count({
        where: { businessId, status: "completed", date: { gte: todayStart, lt: todayEnd } },
      }),

      // Sum today's completed sales
      db.transaction.aggregate({
        where: { businessId, status: "completed", date: { gte: todayStart, lt: todayEnd } },
        _sum: { total: true },
      }),

      // Sum today's profit
      db.transaction.aggregate({
        where: { businessId, status: "completed", date: { gte: todayStart, lt: todayEnd } },
        _sum: { profit: true },
      }),

      // Count active products
      db.product.count({
        where: { businessId, isActive: true },
      }),

      // Count low stock products (stock <= minStock)
      db.product.count({
        where: { businessId, isActive: true, stock: { lte: 0 } }, // We'll do the real low stock below
      }),

      // Count customers
      db.customer.count({
        where: { businessId },
      }),

      // Last 10 transactions
      db.transaction.findMany({
        where: { businessId },
        include: { items: true, customer: true },
        orderBy: { date: "desc" },
        take: 10,
      }),

      // Last 7 days transactions (for chart)
      db.transaction.findMany({
        where: {
          businessId,
          status: "completed",
          date: {
            gte: new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000),
            lt: todayEnd,
          },
        },
        select: { date: true, total: true },
      }),

      // This month's transactions (for top products)
      db.transactionItem.findMany({
        where: {
          businessId,
          transaction: {
            status: "completed",
            date: { gte: monthStart },
          },
        },
        select: { productId: true, productName: true, quantity: true, subtotal: true },
      }),

      // Today's payment method breakdown
      db.transaction.groupBy({
        by: ["paymentType"],
        where: { businessId, status: "completed", date: { gte: todayStart, lt: todayEnd } },
        _sum: { total: true },
        _count: true,
      }),

      // Count today's purchase transactions
      db.purchaseTransaction.count({
        where: { businessId, status: 'received', date: { gte: todayStart, lt: todayEnd } },
      }),

      // Sum today's purchase totals
      db.purchaseTransaction.aggregate({
        where: { businessId, status: 'received', date: { gte: todayStart, lt: todayEnd } },
        _sum: { total: true },
      }),

      // Outstanding receivables (credit sales)
      db.transaction.findMany({
        where: { businessId, status: 'credit', isCredit: true },
        select: { total: true, paidAmount: true },
      }),

      // Outstanding payables (credit purchases)
      db.purchaseTransaction.findMany({
        where: { businessId, isCredit: true, status: { not: 'cancelled' } },
        select: { total: true, paidAmount: true },
      }),
    ]);

    // Low stock: products where stock <= minStock
    const allProducts = await db.product.findMany({
      where: { businessId, isActive: true, isTrackStock: true },
      select: { id: true, stock: true, minStock: true },
    });
    const lowStockCount = allProducts.filter((p) => p.stock <= p.minStock).length;

    // Sales by day (last 7 days)
    const salesByDay: { date: string; total: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date(todayStart.getTime() - i * 24 * 60 * 60 * 1000);
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
      const dayKey = dayStart.toISOString().slice(0, 10);
      const dayTotal = last7DaysTransactions
        .filter((t) => {
          const tDate = new Date(t.date);
          return tDate >= dayStart && tDate < dayEnd;
        })
        .reduce((sum, t) => sum + t.total, 0);
      salesByDay.push({ date: dayKey, total: dayTotal });
    }

    // Top 5 products this month
    const productSales: Record<string, { name: string; quantity: number; revenue: number }> = {};
    for (const item of monthTransactions) {
      if (!productSales[item.productId]) {
        productSales[item.productId] = {
          name: item.productName,
          quantity: 0,
          revenue: 0,
        };
      }
      productSales[item.productId].quantity += item.quantity;
      productSales[item.productId].revenue += item.subtotal;
    }
    const topProducts = Object.values(productSales)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Payment method breakdown
    const paymentMethodBreakdown = todayPaymentBreakdown.map((pm) => ({
      paymentType: pm.paymentType,
      total: pm._sum.total || 0,
      count: pm._count,
    }));

    return NextResponse.json({
      todaySales: todaySalesResult._sum.total || 0,
      todayTransactions,
      todayProfit: todayProfitResult._sum.profit || 0,
      totalProducts,
      lowStockProducts: lowStockCount,
      totalCustomers,
      recentTransactions,
      salesByDay,
      topProducts,
      paymentMethodBreakdown,
      todayPurchases,
      todayPurchaseTotal: todayPurchaseTotalResult._sum.total || 0,
      totalReceivables: creditTransactions.reduce((sum, t) => sum + Math.max(0, t.total - t.paidAmount), 0),
      totalPayables: creditPurchaseTransactions.reduce((sum, t) => sum + Math.max(0, t.total - t.paidAmount), 0),
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}