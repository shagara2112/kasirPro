import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { db } from "@/lib/db";
import { authOptions } from "@/lib/auth";

const DEFAULT_PAYMENT_METHODS = [
  { name: "Cash", type: "cash" },
  { name: "QRIS", type: "digital" },
  { name: "GoPay", type: "digital" },
  { name: "OVO", type: "digital" },
  { name: "Debit BCA", type: "edc" },
];

/**
 * Finalize Google OAuth registration: create a business (and default outlet +
 * payment methods) for the logged-in Google user who has no business yet.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const userEmail = (session?.user as { email?: string } | undefined)?.email;

    if (!userEmail) {
      return NextResponse.json({ error: "Sesi Google tidak ditemukan" }, { status: 401 });
    }

    const { businessName } = await request.json().catch(() => ({}));
    if (!businessName || typeof businessName !== "string" || !businessName.trim()) {
      return NextResponse.json({ error: "Nama usaha wajib diisi" }, { status: 400 });
    }

    const existingUser = await db.user.findUnique({
      where: { email: userEmail },
      include: { business: true },
    });
    if (!existingUser) {
      return NextResponse.json({ error: "User belum terdaftar via Google" }, { status: 404 });
    }
    if (existingUser.businessId && existingUser.business) {
      return NextResponse.json({ error: "Sudah memiliki usaha" }, { status: 400 });
    }

    const slug = businessName
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");

    // Ensure slug uniqueness
    let finalSlug = slug;
    let suffix = 1;
    while (await db.business.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${slug}-${suffix++}`;
    }

    const result = await db.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: { name: businessName.trim(), slug: finalSlug },
      });

      await tx.user.update({
        where: { id: existingUser.id },
        data: { businessId: business.id },
      });

      await tx.outlet.create({
        data: { name: "Toko Utama", isMain: true, businessId: business.id },
      });

      await tx.paymentMethod.createMany({
        data: DEFAULT_PAYMENT_METHODS.map((pm) => ({
          name: pm.name,
          type: pm.type,
          businessId: business.id,
        })),
      });

      return business;
    });

    return NextResponse.json({
      business: {
        id: result.id,
        name: result.name,
        slug: result.slug,
        subscriptionPlan: result.subscriptionPlan,
        subscriptionStatus: result.subscriptionStatus,
        taxRate: result.taxRate,
      },
      user: {
        id: existingUser.id,
        name: existingUser.name,
        email: existingUser.email,
        role: existingUser.role,
        businessId: result.id,
        avatar: existingUser.avatar,
      },
    });
  } catch (error) {
    console.error("Complete Google registration error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
