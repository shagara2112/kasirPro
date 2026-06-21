import { Suspense } from "react";
import { GoogleCallbackPage } from "@/components/auth/google-callback-page";

export const dynamic = "force-dynamic";

export default function GoogleCallbackRoute() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-emerald-700">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-white border-t-transparent" />
        </div>
      }
    >
      <GoogleCallbackPage />
    </Suspense>
  );
}
