import { createClient } from "@/lib/supabase/server";
import { LogClient } from "./LogClient";
import { Lock } from "lucide-react";

export default async function LogPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.is_anonymous) {
    return (
      <div className="flex flex-col items-center gap-4 pt-16 text-center px-4">
        <div className="w-14 h-14 rounded-full bg-[#2F3A28]/10 flex items-center justify-center">
          <Lock size={24} className="text-[#2F3A28]/50" />
        </div>
        <div>
          <p className="font-serif text-xl text-[#2F3A28]">Sign in to use Quick Log</p>
          <p className="text-sm text-[#2F3A28]/60 mt-2 max-w-xs mx-auto">
            AI logging is only available to farm members. Sign in with your account to use this feature.
          </p>
        </div>
        <a
          href="/login"
          className="mt-2 px-6 py-3 rounded-full bg-[#2F3A28] text-[#F7F5ED] text-sm font-medium hover:bg-[#10210F] transition-all active:scale-95"
        >
          Sign in
        </a>
      </div>
    );
  }

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id")
    .eq("user_id", user!.id)
    .single();

  const farmId = membership!.farm_id;

  const [{ data: livestock }, { data: hives }, { data: seedlings }] = await Promise.all([
    supabase.from("livestock").select("id, tag, current_weight").eq("farm_id", farmId).order("tag"),
    supabase.from("hives").select("id, name").eq("farm_id", farmId).order("name"),
    supabase.from("seedlings").select("id, variety").eq("farm_id", farmId).order("variety"),
  ]);

  return (
    <LogClient
      farmId={farmId}
      livestock={livestock ?? []}
      hives={hives ?? []}
      seedlings={seedlings ?? []}
    />
  );
}
