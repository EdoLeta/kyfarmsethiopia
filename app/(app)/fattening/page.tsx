import { createClient } from "@/lib/supabase/server";
import { FatteningClient } from "./FatteningClient";

export default async function FatteningPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user!.id)
    .single();

  const farmId = membership!.farm_id;

  const [{ data: oxen }, { data: measurements }] = await Promise.all([
    supabase.from("ox_profiles").select("*").eq("farm_id", farmId).order("created_at"),
    supabase.from("ox_measurements").select("*").eq("farm_id", farmId).order("date", { ascending: false }),
  ]);

  return (
    <FatteningClient
      farmId={farmId}
      oxen={oxen ?? []}
      measurements={measurements ?? []}
    />
  );
}
