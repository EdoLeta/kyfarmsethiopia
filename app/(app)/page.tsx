import { createClient } from "@/lib/supabase/server";
import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user!.id)
    .single();

  const farmId = membership!.farm_id;

  const [
    { data: seedlings },
    { data: hives },
    { data: harvests },
    { data: livestock },
    { data: sales },
    { data: expenses },
  ] = await Promise.all([
    supabase.from("seedlings").select("variety, qty, ready, sown, status").eq("farm_id", farmId),
    supabase.from("hives").select("name, last_inspection").eq("farm_id", farmId),
    supabase.from("harvests").select("kg").eq("farm_id", farmId),
    supabase.from("livestock").select("tag, current_weight, target_weight").eq("farm_id", farmId),
    supabase.from("sales").select("amount_etb, date").eq("farm_id", farmId),
    supabase.from("expenses").select("amount_etb, date").eq("farm_id", farmId),
  ]);

  return (
    <DashboardClient
      seedlings={seedlings ?? []}
      hives={hives ?? []}
      harvests={harvests ?? []}
      livestock={livestock ?? []}
      sales={sales ?? []}
      expenses={expenses ?? []}
    />
  );
}
