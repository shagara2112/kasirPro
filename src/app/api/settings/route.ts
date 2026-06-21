import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";

// GET: Get business settings
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const business = await db.business.findUnique({
      where: { id: businessId },
      select: {
        id: true,
        name: true,
        slug: true,
        logo: true,
        address: true,
        phone: true,
        email: true,
        taxId: true,
        taxRate: true,
        footerText: true,
        businessType: true,
        receiptShowLogo: true,
        receiptShowAddress: true,
        receiptShowNpwp: true,
        receiptPaperSize: true,
        receiptCopies: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        subscriptionExpiry: true,
        maxProducts: true,
        maxEmployees: true,
        maxOutlets: true,
      },
    });

    if (!business) {
      return NextResponse.json({ error: "Business not found" }, { status: 404 });
    }

    return NextResponse.json(business);
  } catch (error) {
    console.error("Get settings error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PUT: Update business settings
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      businessId, name, address, phone, email, taxId, taxRate, footerText,
      businessType, receiptShowLogo, receiptShowAddress, receiptShowNpwp,
      receiptPaperSize, receiptCopies,
    } = body;

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    const business = await db.business.update({
      where: { id: businessId },
      data: {
        ...(name && { name }),
        ...(address !== undefined && { address }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(taxId !== undefined && { taxId }),
        ...(taxRate !== undefined && { taxRate: parseFloat(taxRate) || 11 }),
        ...(footerText !== undefined && { footerText }),
        ...(businessType !== undefined && { businessType }),
        ...(receiptShowLogo !== undefined && { receiptShowLogo: !!receiptShowLogo }),
        ...(receiptShowAddress !== undefined && { receiptShowAddress: !!receiptShowAddress }),
        ...(receiptShowNpwp !== undefined && { receiptShowNpwp: !!receiptShowNpwp }),
        ...(receiptPaperSize !== undefined && { receiptPaperSize }),
        ...(receiptCopies !== undefined && { receiptCopies: parseInt(receiptCopies) || 1 }),
      },
      select: {
        id: true,
        name: true,
        slug: true,
        logo: true,
        address: true,
        phone: true,
        email: true,
        taxId: true,
        taxRate: true,
        footerText: true,
        businessType: true,
        receiptShowLogo: true,
        receiptShowAddress: true,
        receiptShowNpwp: true,
        receiptPaperSize: true,
        receiptCopies: true,
        subscriptionPlan: true,
        subscriptionStatus: true,
        subscriptionExpiry: true,
        maxProducts: true,
        maxEmployees: true,
        maxOutlets: true,
      },
    });

    await recordAudit({
      businessId,
      action: "update",
      entity: "settings",
      entityId: businessId,
      description: "Pengaturan bisnis diperbarui",
      metadata: { fields: Object.keys(body).filter((k) => k !== "businessId") },
    });

    return NextResponse.json(business);
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}