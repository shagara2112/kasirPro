import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { db } from "@/lib/db";

/**
 * If no secret is configured, derive a stable one per-machine so dev keeps
 * working. In production ALWAYS set NEXTAUTH_SECRET explicitly.
 */
function getSecret(): string {
  const s = process.env.NEXTAUTH_SECRET;
  if (s) return s;
  // Fallback for local dev only (do NOT rely on this in production)
  return "kasirpro-dev-secret-change-me-" + (process.env.USERDOMAIN || "local");
}

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
      authorization: {
        params: {
          prompt: "select_account",
        },
      },
    }),
  ],
  session: {
    strategy: "jwt",
  },
  secret: getSecret(),
  callbacks: {
    /**
     * On every sign-in: find-or-create the user. New Google users are created
     * WITHOUT a business so the frontend can prompt for a business name
     * (registration step). Returning users with a business proceed directly.
     */
    async signIn({ user, account }) {
      if (!user.email) return false;

      const googleId = account?.providerAccountId;

      const existing = await db.user.findUnique({
        where: { email: user.email },
      });

      if (existing) {
        // Link googleId to the account if logging in via Google for the first time
        if (!existing.googleId && googleId && existing.provider === "credentials") {
          await db.user.update({
            where: { id: existing.id },
            data: { googleId, provider: "google", avatar: user.image ?? existing.avatar },
          });
        } else if (!existing.googleId && googleId) {
          await db.user.update({
            where: { id: existing.id },
            data: { googleId },
          });
        }
        return true;
      }

      // Brand-new user: create WITHOUT business. Frontend completes registration.
      await db.user.create({
        data: {
          email: user.email,
          name: user.name || user.email.split("@")[0],
          avatar: user.image ?? null,
          password: Buffer.from(`google:${googleId ?? user.email}`).toString("base64"),
          provider: "google",
          googleId: googleId ?? null,
          role: "owner",
        },
      });
      return true;
    },

    /**
     * Embed essential user info (incl. businessId flag) into the JWT so the
     * client can decide next step without an extra DB round-trip per request.
     */
    async jwt({ token, user }) {
      if (user) {
        const dbUser = await db.user.findUnique({
          where: { email: user.email! },
          select: { id: true, role: true, businessId: true, provider: true },
        });
        if (dbUser) {
          token.uid = dbUser.id;
          token.role = dbUser.role;
          token.businessId = dbUser.businessId ?? undefined;
          token.provider = dbUser.provider;
          token.needsRegistration = !dbUser.businessId;
        }
      }
      return token;
    },

    /**
     * Expose the embedded fields to the client session.
     */
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.uid as string | undefined;
        (session.user as { role?: string }).role = token.role as string | undefined;
        (session.user as { businessId?: string }).businessId = token.businessId as
          | string
          | undefined;
        (session.user as { needsRegistration?: boolean }).needsRegistration = token.needsRegistration as
          | boolean
          | undefined;
      }
      return session;
    },
  },
  pages: {
    signIn: "/",
    error: "/",
  },
}
