import { createClient } from "@/lib/supabase/server";
import { HivesClient } from "./HivesClient";

export default async function HivesPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user!.id)
    .single();

  const farmId = membership!.farm_id;

  const [{ data: hives }, { data: harvests }] = await Promise.all([
    supabase.from("hives").select("*").eq("farm_id", farmId).order("created_at"),
    supabase.from("harvests").select("*").eq("farm_id", farmId).order("date", { ascending: false }),
  ]);

  const { open } = await searchParams;
  return <HivesClient farmId={farmId} hives={hives ?? []} harvests={harvests ?? []} autoOpen={open} />;
}
