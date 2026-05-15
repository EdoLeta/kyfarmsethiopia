"use client";

import { createBrowserClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ConfirmPage() {
  const router = useRouter();

  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token");

    if (!accessToken || !refreshToken) {
      router.replace("/login?error=auth");
      return;
    }

    const supabase = createBrowserClient();
    supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken }).then(({ error }) => {
      if (error) {
        router.replace("/login?error=auth");
      } else {
        router.replace("/");
      }
    });
  }, [router]);

  return (
    <div className="min-h-dvh flex items-center justify-center">
      <p className="text-forest/60 font-sans">Signing you in…</p>
    </div>
  );
}
