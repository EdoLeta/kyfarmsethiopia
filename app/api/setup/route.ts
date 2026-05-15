import { createClient as createServerClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { farmName } = await request.json();

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const { data: farm, error: farmErr } = await admin
    .from("farms")
    .insert({ name: farmName })
    .select()
    .single();

  if (farmErr || !farm) {
    return NextResponse.json({ error: farmErr?.message ?? "Failed to create farm" }, { status: 500 });
  }

  const { error: memberErr } = await admin
    .from("farm_members")
    .insert({ farm_id: farm.id, user_id: user.id, role: "owner" });

  if (memberErr) {
    return NextResponse.json({ error: memberErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
