import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: Generate reports
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const type = searchParams.get("type") || "sales";
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    // Build date filter
    const dateFilter: Record<string, unknown> = {};
    if (dateFrom) dateFilter.gte = new Date(dateFrom);
    if (dateTo) dateFilter.lte = new Date(dateTo);

    switch (type) {
      case "sales": {
        const transactionWhere: Record<string, unknown> = {
          businessId,
          status: "completed",
        };
        if (dateFrom || dateTo) {
          transactionWhere.date = dateFilter;
        }

        const transactions = await db.transaction.findMany({
          where: transactionWhere,
          select: { total: true, profit: true },
        });

        const totalRevenue = transactions.reduce((sum, t) => sum + t.total, 0);
        const totalProfit = transactions.reduce((sum, t) => sum + t.profit, 0);
        const transactionCount = transactions.length;
        const avgTransactionValue = transactionCount > 0 ? totalRevenue / transactionCount : 0;

        return NextResponse.json({
          type: "sales",
          totalRevenue,
          totalProfit,
          transactionCount,
          avgTransactionValue,
          dateFrom: dateFrom || null,
          dateTo: dateTo || null,
        });
      }

      case "inventory": {
        const products = await db.product.findMany({
          where: { businessId, isActive: true },
          include: { category: true },
          orderBy: { stock: "asc" },
        });

        const totalProducts = products.length;
        const totalStockValue = products.reduce(
          (sum, p) => sum + p.stock * p.buyPrice,
          0
        );
        const lowStockProducts = products.filter((p) => p.stock <= p.minStock);
        const outOfStockProducts = products.filter((p) => p.stock <= 0);

        // Group by category
        const categoryBreakdown: Record<string, { count: number; totalStock: number }> = {};
        for (const p of products) {
          const catName = p.category?.name || "Uncategorized";
          if (!categoryBreakdown[catName]) {
            categoryBreakdown[catName] = { count: 0, totalStock: 0 };
          }
          categoryBreakdown[catName].count++;
          categoryBreakdown[catName].totalStock += p.stock;
        }

        return NextResponse.json({
          type: "inventory",
          totalProducts,
          totalStockValue,
          lowStockCount: lowStockProducts.length,
          outOfStockCount: outOfStockProducts.length,
          lowStockProducts,
          outOfStockProducts,
          categoryBreakdown,
        });
      }

      case "profit": {
        const transactionWhere: Record<string, unknown> = {
          businessId,
          status: "completed",
        };
        if (dateFrom || dateTo) {
          transactionWhere.date = dateFilter;
        }

        const transactions = await db.transaction.findMany({
          where: transactionWhere,
          select: { profit: true, subtotal: true, tax: true },
        });

        const totalProfit = transactions.reduce((sum, t) => sum + t.profit, 0);
        const totalRevenue = transactions.reduce((sum, t) => sum + t.subtotal, 0);
        const totalTax = transactions.reduce((sum, t) => sum + t.tax, 0);
        const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

        // Also get total expenses for the same period
        const expenseWhere: Record<string, unknown> = { businessId };
        if (dateFrom || dateTo) {
          expenseWhere.date = dateFilter;
        }
        const expenses = await db.expense.findMany({
          where: expenseWhere,
          select: { amount: true },
        });
        const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
        const netProfit = totalProfit - totalExpenses;

        return NextResponse.json({
          type: "profit",
          totalProfit,
          totalRevenue,
          totalTax,
          totalExpenses,
          netProfit,
          profitMargin,
          dateFrom: dateFrom || null,
          dateTo: dateTo || null,
        });
      }

      case "expense": {
        const expenseWhere: Record<string, unknown> = { businessId };
        if (dateFrom || dateTo) {
          expenseWhere.date = dateFilter;
        }

        const expenses = await db.expense.findMany({
          where: expenseWhere,
        });

        const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

        // Group by category
        const byCategory: Record<string, number> = {};
        for (const e of expenses) {
          if (!byCategory[e.category]) {
            byCategory[e.category] = 0;
          }
          byCategory[e.category] += e.amount;
        }

        const breakdown = Object.entries(byCategory).map(([category, amount]) => ({
          category,
          amount,
          percentage: totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0,
        }));

        // Sort by amount descending
        breakdown.sort((a, b) => b.amount - a.amount);

        return NextResponse.json({
          type: "expense",
          totalExpenses,
          transactionCount: expenses.length,
          breakdown,
          dateFrom: dateFrom || null,
          dateTo: dateTo || null,
        });
      }

      default:
        return NextResponse.json({ error: "Invalid report type. Use: sales, inventory, profit, expense" }, { status: 400 });
    }
  } catch (error) {
    console.error("Report error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}