import { createClient } from "@/lib/supabase/server";
import { SeedlingsClient } from "./SeedlingsClient";

export default async function SeedlingsPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user!.id)
    .single();

  const { data: seedlings } = await supabase
    .from("seedlings")
    .select("*")
    .eq("farm_id", membership!.farm_id)
    .order("ready", { ascending: true });

  const { open } = await searchParams;
  return <SeedlingsClient farmId={membership!.farm_id} seedlings={seedlings ?? []} autoOpen={open} />;
}
