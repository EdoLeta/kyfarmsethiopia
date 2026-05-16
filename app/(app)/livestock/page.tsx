import { createClient } from "@/lib/supabase/server";
import { LivestockClient } from "./LivestockClient";

export default async function LivestockPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user!.id)
    .single();

  const farmId = membership!.farm_id;

  const [{ data: livestock }, { data: weightLogs }] = await Promise.all([
    supabase.from("livestock").select("*").eq("farm_id", farmId).order("created_at"),
    supabase.from("weight_logs").select("*").eq("farm_id", farmId).order("date"),
  ]);

  const { open } = await searchParams;
  return <LivestockClient farmId={farmId} livestock={livestock ?? []} weightLogs={weightLogs ?? []} autoOpen={open} />;
}
