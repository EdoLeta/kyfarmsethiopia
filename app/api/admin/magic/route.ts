import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

// TEMPORARY route — delete after first sign-in
export async function GET() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    return NextResponse.json({ error: "Service key not configured" }, { status: 500 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceKey,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const { error } = await supabase.auth.admin.updateUserById(
    "63ae3ed8-2fa2-47e0-b422-294b6fa5e89c",
    { password: "KYFarms2024!" }
  );

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, message: "Password set to: KYFarms2024!" });
}
