import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

const FAKE_PLANTS = [
  { variety: "Roma Tomato",    qty: 48,  sown: "2026-05-01", ready: "2026-07-15", status: "Seedling",      notes: "Greenhouse tray A" },
  { variety: "Spinach",        qty: 120, sown: "2026-05-10", ready: "2026-06-19", status: "Seedling",      notes: null },
  { variety: "Cabbage",        qty: 72,  sown: "2026-04-15", ready: "2026-07-14", status: "Rooting",       notes: "Moved to outdoor bed" },
  { variety: "Jalapeño",       qty: 36,  sown: "2026-04-01", ready: "2026-06-10", status: "Ready to sell", notes: "Ready for market" },
  { variety: "Basil",          qty: 200, sown: "2026-05-05", ready: "2026-05-30", status: "Ready to sell", notes: "Fragrant batch" },
  { variety: "Kale",           qty: 90,  sown: "2026-03-20", ready: "2026-05-14", status: "Sold",          notes: "Sold to local market" },
  { variety: "Cherry Tomato",  qty: 60,  sown: "2026-05-12", ready: "2026-07-16", status: "Seedling",      notes: null },
  { variety: "Lettuce",        qty: 150, sown: "2026-05-08", ready: "2026-06-07", status: "Rooting",       notes: "Mixed varieties" },
];

export async function POST() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user.id)
    .single();

  if (!membership) return NextResponse.json({ error: "No farm found" }, { status: 404 });

  const { error } = await supabase.from("seedlings").insert(
    FAKE_PLANTS.map((p) => ({ ...p, farm_id: membership.farm_id, location: null, photo_url: null }))
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true, inserted: FAKE_PLANTS.length });
}

export async function DELETE() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user.id)
    .single();

  if (!membership) return NextResponse.json({ error: "No farm found" }, { status: 404 });

  const varieties = FAKE_PLANTS.map((p) => p.variety);
  const { error } = await supabase
    .from("seedlings")
    .delete()
    .eq("farm_id", membership.farm_id)
    .in("variety", varieties);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
