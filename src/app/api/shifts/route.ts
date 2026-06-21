import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { recordAudit } from "@/lib/audit";

function generateShiftNo(count: number): string {
  return `SHIFT-${(count + 1).toString().padStart(3, "0")}`;
}

// GET: List shifts or get the currently open shift
// ?businessId=...&open=true  -> returns the open shift (or null)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const businessId = searchParams.get("businessId");
    const open = searchParams.get("open");
    const limit = parseInt(searchParams.get("limit") || "50");

    if (!businessId) {
      return NextResponse.json({ error: "businessId is required" }, { status: 400 });
    }

    if (open === "true") {
      const openShift = await db.shift.findFirst({
        where: { businessId, status: "open" },
        orderBy: { openedAt: "desc" },
      });
      return NextResponse.json({ data: openShift });
    }

    const shifts = await db.shift.findMany({
      where: { businessId },
      orderBy: { openedAt: "desc" },
      take: Math.min(limit, 200),
    });

    return NextResponse.json({ data: shifts });
  } catch (error) {
    console.error("List shifts error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST: Open a new shift
// Body: { businessId, employeeName, employeeId?, openingCash }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { businessId, employeeName, employeeId, openingCash } = body;

    if (!businessId || !employeeName) {
      return NextResponse.json(
        { error: "businessId dan employeeName wajib diisi" },
        { status: 400 }
      );
    }

    // Prevent opening if one is already open
    const existing = await db.shift.findFirst({
      where: { businessId, status: "open" },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Masih ada shift terbuka (${existing.employeeName}). Tutup dulu.` },
        { status: 400 }
      );
    }

    const todayCount = await db.shift.count({
      where: {
        businessId,
        openedAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
      },
    });

    const shift = await db.shift.create({
      data: {
        shiftNumber: todayCount + 1,
        employeeId: employeeId || null,
        employeeName,
        openingCash: Number(openingCash) || 0,
        status: "open",
        businessId,
      },
    });

    await recordAudit({
      businessId,
      action: "shift_open",
      entity: "shift",
      entityId: shift.id,
      description: `Shift dibuka oleh ${employeeName} (kas awal ${shift.openingCash})`,
      metadata: { shiftNumber: shift.shiftNumber, openingCash: shift.openingCash },
      userName: employeeName,
    });

    return NextResponse.json(shift, { status: 201 });
  } catch (error) {
    console.error("Open shift error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
