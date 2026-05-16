import { createClient } from "@/lib/supabase/server";
import { SalesClient } from "./SalesClient";

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user!.id)
    .single();

  const farmId = membership!.farm_id;

  const [{ data: sales }, { data: expenses }] = await Promise.all([
    supabase.from("sales").select("*").eq("farm_id", farmId).order("date", { ascending: false }),
    supabase.from("expenses").select("*").eq("farm_id", farmId).order("date", { ascending: false }),
  ]);

  const { open } = await searchParams;
  return <SalesClient farmId={farmId} sales={sales ?? []} expenses={expenses ?? []} autoOpen={open} />;
}
