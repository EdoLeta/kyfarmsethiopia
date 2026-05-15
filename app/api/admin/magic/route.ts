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

  const { data, error } = await supabase.auth.admin.generateLink({
    type: "magiclink",
    email: "edokinfel@gmail.com",
    options: {
      redirectTo: "https://ky-farms.vercel.app/auth/callback",
    },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.redirect(data.properties.action_link);
}
