import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { db } from "@/lib/db";
import { authOptions } from "@/lib/auth";

/**
 * Returns the logged-in Google session user (+ business if any) so the client
 * can populate the zustand store after the OAuth callback.
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const sessionUser = session?.user as { email?: string } | undefined;

    if (!sessionUser?.email) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    const dbUser = await db.user.findUnique({
      where: { email: sessionUser.email },
      include: { business: true },
    });

    if (!dbUser) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      needsRegistration: !dbUser.businessId,
      user: {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        role: dbUser.role,
        businessId: dbUser.businessId,
        avatar: dbUser.avatar,
        provider: dbUser.provider,
      },
      business: dbUser.business
        ? {
            id: dbUser.business.id,
            name: dbUser.business.name,
            slug: dbUser.business.slug,
            subscriptionPlan: dbUser.business.subscriptionPlan,
            subscriptionStatus: dbUser.business.subscriptionStatus,
            taxRate: dbUser.business.taxRate,
            logo: dbUser.business.logo,
            address: dbUser.business.address,
            phone: dbUser.business.phone,
            email: dbUser.business.email,
            taxId: dbUser.business.taxId,
            footerText: dbUser.business.footerText,
            businessType: dbUser.business.businessType,
            receiptShowLogo: dbUser.business.receiptShowLogo,
            receiptShowAddress: dbUser.business.receiptShowAddress,
            receiptShowNpwp: dbUser.business.receiptShowNpwp,
            receiptPaperSize: dbUser.business.receiptPaperSize,
            receiptCopies: dbUser.business.receiptCopies,
          }
        : null,
    });
  } catch (error) {
    console.error("Get Google session error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
