import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    // Find user by email
    const user = await db.user.findUnique({
      where: { email },
      include: { business: true },
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
    }

    // Decode stored password (base64) and compare
    const decodedStoredPassword = Buffer.from(user.password, "base64").toString();

    if (decodedStoredPassword !== password) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 400 });
    }

    // Superadmin login: no business context
    if (user.role === "superadmin") {
      return NextResponse.json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          businessId: null,
        },
        business: null,
      });
    }

    // Regular user: require business
    if (!user.business) {
      return NextResponse.json({ error: "User has no associated business" }, { status: 400 });
    }

    // Return user + business (without password)
    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        businessId: user.businessId,
        avatar: user.avatar,
        provider: user.provider,
      },
      business: {
        id: user.business.id,
        name: user.business.name,
        slug: user.business.slug,
        subscriptionPlan: user.business.subscriptionPlan,
        subscriptionStatus: user.business.subscriptionStatus,
        taxRate: user.business.taxRate,
        logo: user.business.logo,
        address: user.business.address,
        phone: user.business.phone,
        email: user.business.email,
        taxId: user.business.taxId,
        footerText: user.business.footerText,
        businessType: user.business.businessType,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}