import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: List vouchers
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const code = searchParams.get("code"); // for POS validation
    const activeOnly = searchParams.get("active") === "true";

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const where: Record<string, unknown> = { businessId };

    if (code) {
      where.code = code.toUpperCase();
    }

    if (activeOnly) {
      where.isActive = true;
    }

    const vouchers = await db.voucher.findMany({
      where,
      include: {
        _count: { select: { transactions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(vouchers);
  } catch (error) {
    console.error("List vouchers error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Create voucher
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessId,
      code,
      name,
      type,
      value,
      minPurchase,
      maxDiscount,
      usageLimit,
      validFrom,
      validUntil,
      isActive,
    } = body;

    if (!businessId || !code || !name || !type || value === undefined) {
      return NextResponse.json(
        { error: "businessId, code, name, type, and value are required" },
        { status: 400 }
      );
    }

    if (type !== "percentage" && type !== "flat") {
      return NextResponse.json({ error: "Type must be 'percentage' or 'flat'" }, { status: 400 });
    }

    // Check if code already exists
    const existing = await db.voucher.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (existing) {
      return NextResponse.json({ error: "Kode voucher sudah digunakan" }, { status: 400 });
    }

    const voucher = await db.voucher.create({
      data: {
        businessId,
        code: code.toUpperCase(),
        name,
        type,
        value: parseFloat(value) || 0,
        minPurchase: parseFloat(minPurchase) || 0,
        maxDiscount: maxDiscount ? parseFloat(maxDiscount) : null,
        usageLimit: parseInt(usageLimit) || 0,
        validFrom: validFrom ? new Date(validFrom) : null,
        validUntil: validUntil ? new Date(validUntil) : null,
        isActive: isActive !== undefined ? isActive : true,
      },
    });

    return NextResponse.json(voucher, { status: 201 });
  } catch (error) {
    console.error("Create voucher error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update voucher
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, code, name, type, value, minPurchase, maxDiscount, usageLimit, validFrom, validUntil, isActive } = body;

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    // Check code uniqueness if changing
    if (code) {
      const existing = await db.voucher.findUnique({
        where: { code: code.toUpperCase() },
      });
      if (existing && existing.id !== id) {
        return NextResponse.json({ error: "Kode voucher sudah digunakan" }, { status: 400 });
      }
    }

    const voucher = await db.voucher.update({
      where: { id },
      data: {
        ...(code && { code: code.toUpperCase() }),
        ...(name && { name }),
        ...(type && { type }),
        ...(value !== undefined && { value: parseFloat(value) }),
        ...(minPurchase !== undefined && { minPurchase: parseFloat(minPurchase) }),
        ...(maxDiscount !== undefined && { maxDiscount: maxDiscount ? parseFloat(maxDiscount) : null }),
        ...(usageLimit !== undefined && { usageLimit: parseInt(usageLimit) }),
        ...(validFrom !== undefined && { validFrom: validFrom ? new Date(validFrom) : null }),
        ...(validUntil !== undefined && { validUntil: validUntil ? new Date(validUntil) : null }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    return NextResponse.json(voucher);
  } catch (error) {
    console.error("Update voucher error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// DELETE: Delete voucher
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    await db.voucher.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete voucher error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}