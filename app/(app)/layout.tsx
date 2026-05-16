import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { FarmSettings } from "@/components/FarmSettings";
import { Leaf } from "lucide-react";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id, farms(id, name, instagram, facebook, tiktok)")
    .eq("user_id", user.id)
    .single();

  if (!membership) redirect("/setup");

  const farmRaw = Array.isArray(membership.farms) ? membership.farms[0] : membership.farms;
  const farm = farmRaw as { id: string; name: string; instagram: string | null; facebook: string | null; tiktok: string | null } | null;

  return (
    <div className="min-h-dvh">
      <header className="px-5 pt-6 pb-3 max-w-2xl mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-[#3d4a2a] flex items-center justify-center">
              <Leaf size={18} className="text-[#f5efe0]" />
            </div>
            <div>
              <p className="font-serif text-lg text-[#2d3820] leading-none">{farm?.name ?? "KY Farms"}</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-[#3d4a2a]/60">Field journal</p>
            </div>
          </div>
          {farm && <FarmSettings farm={farm} />}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-5 pb-32">
        {children}
      </main>

      <BottomNav />
    </div>
  );
}
