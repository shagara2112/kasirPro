import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

const DEFAULT_PAYMENT_METHODS = [
  { name: "Cash", type: "cash" },
  { name: "QRIS", type: "digital" },
  { name: "GoPay", type: "digital" },
  { name: "OVO", type: "digital" },
  { name: "Debit BCA", type: "edc" },
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password, name, businessName } = body;

    if (!email || !password || !name || !businessName) {
      return NextResponse.json(
        { error: "Email, password, name, and businessName are required" },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: "Email already registered" }, { status: 400 });
    }

    // Generate slug from business name
    const slug = businessName.toLowerCase().replace(/\s+/g, "-");

    // Check if slug already exists
    const existingBusiness = await db.business.findUnique({ where: { slug } });
    if (existingBusiness) {
      return NextResponse.json({ error: "Business name already taken" }, { status: 400 });
    }

    // Encode password as base64
    const encodedPassword = Buffer.from(password).toString("base64");

    // Use a transaction to create everything atomically
    const result = await db.$transaction(async (tx) => {
      // 1. Create Business
      const business = await tx.business.create({
        data: {
          name: businessName,
          slug,
        },
      });

      // 2. Create User (owner)
      const user = await tx.user.create({
        data: {
          email,
          password: encodedPassword,
          name,
          role: "owner",
          businessId: business.id,
        },
      });

      // 3. Create default "Toko Utama" outlet
      await tx.outlet.create({
        data: {
          name: "Toko Utama",
          isMain: true,
          businessId: business.id,
        },
      });

      // 4. Create default payment methods
      await tx.paymentMethod.createMany({
        data: DEFAULT_PAYMENT_METHODS.map((pm) => ({
          name: pm.name,
          type: pm.type,
          businessId: business.id,
        })),
      });

      return { user, business };
    });

    return NextResponse.json({
      user: {
        id: result.user.id,
        name: result.user.name,
        email: result.user.email,
        role: result.user.role,
        businessId: result.user.businessId,
      },
      business: {
        id: result.business.id,
        name: result.business.name,
        slug: result.business.slug,
        subscriptionPlan: result.business.subscriptionPlan,
        subscriptionStatus: result.business.subscriptionStatus,
      },
    });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}