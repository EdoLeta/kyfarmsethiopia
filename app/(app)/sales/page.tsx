import { createClient } from "@/lib/supabase/server";
import { SalesClient } from "./SalesClient";

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ open?: string; animal?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user!.id)
    .single();

  const farmId = membership!.farm_id;

  const [{ data: sales }, { data: expenses }, { data: livestock }, { data: seedlings }, { data: hives }] = await Promise.all([
    supabase.from("sales").select("*").eq("farm_id", farmId).order("date", { ascending: false }),
    supabase.from("expenses").select("*").eq("farm_id", farmId).order("date", { ascending: false }),
    supabase.from("livestock").select("id, tag").eq("farm_id", farmId).order("tag"),
    supabase.from("seedlings").select("id, variety").eq("farm_id", farmId).order("variety"),
    supabase.from("hives").select("id, name").eq("farm_id", farmId).order("name"),
  ]);

  const { open, animal } = await searchParams;
  return <SalesClient farmId={farmId} sales={sales ?? []} expenses={expenses ?? []} livestock={livestock ?? []} seedlings={seedlings ?? []} hives={hives ?? []} autoOpen={open} autoAnimal={animal} />;
}
