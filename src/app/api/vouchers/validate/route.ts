import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

// POST: Validate voucher code for POS
// Body: { businessId, code, subtotal }
// Returns: { valid, voucher?, discountAmount?, message? }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, code, subtotal } = body;

    if (!businessId || !code) {
      return NextResponse.json(
        { valid: false, message: "businessId dan kode voucher wajib diisi" },
        { status: 400 }
      );
    }

    const voucher = await db.voucher.findUnique({
      where: { code: code.toUpperCase().trim() },
    });

    if (!voucher) {
      return NextResponse.json({ valid: false, message: "Kode voucher tidak ditemukan" });
    }

    if (voucher.businessId !== businessId) {
      return NextResponse.json({ valid: false, message: "Voucher tidak berlaku untuk bisnis ini" });
    }

    if (!voucher.isActive) {
      return NextResponse.json({ valid: false, message: "Voucher sudah tidak aktif" });
    }

    const now = new Date();
    if (voucher.validFrom && new Date(voucher.validFrom) > now) {
      return NextResponse.json({ valid: false, message: "Voucher belum berlaku" });
    }
    if (voucher.validUntil && new Date(voucher.validUntil) < now) {
      return NextResponse.json({ valid: false, message: "Voucher sudah kadaluarsa" });
    }

    if (voucher.usageLimit > 0 && voucher.usedCount >= voucher.usageLimit) {
      return NextResponse.json({ valid: false, message: "Batas penggunaan voucher sudah tercapai" });
    }

    const effectiveSubtotal = subtotal || 0;
    if (effectiveSubtotal < voucher.minPurchase) {
      return NextResponse.json({
        valid: false,
        message: `Minimum pembelian ${new Intl.NumberFormat('id-ID').format(voucher.minPurchase)} untuk menggunakan voucher ini`,
      });
    }

    // Calculate discount amount
    let discountAmount = 0;
    if (voucher.type === "percentage") {
      discountAmount = Math.round(effectiveSubtotal * (voucher.value / 100));
      if (voucher.maxDiscount && discountAmount > voucher.maxDiscount) {
        discountAmount = Math.round(voucher.maxDiscount);
      }
    } else {
      discountAmount = voucher.value;
      if (discountAmount > effectiveSubtotal) {
        discountAmount = Math.round(effectiveSubtotal);
      }
    }

    return NextResponse.json({
      valid: true,
      voucher,
      discountAmount,
      message: `Voucher berlaku! Diskon Rp ${new Intl.NumberFormat('id-ID').format(discountAmount)}`,
    });
  } catch (error) {
    console.error("Validate voucher error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}