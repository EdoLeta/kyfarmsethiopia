import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { FarmSettings } from "@/components/FarmSettings";
import { CurrencyProvider } from "@/lib/CurrencyContext";
import { LanguageProvider } from "@/lib/LanguageContext";
import { OfflineBanner } from "@/components/OfflineBanner";
import { OfflineSync } from "@/components/OfflineSync";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id, farms(name)")
    .eq("user_id", user.id)
    .single();

  if (!membership) redirect("/setup");

  const farmName = (membership.farms as unknown as { name: string } | null)?.name ?? "";

  const userName = (user.user_metadata?.display_name as string | undefined) ?? "";
  const firstName = userName.split(" ")[0];

  return (
    <LanguageProvider>
    <CurrencyProvider>
    <div className="min-h-dvh">
      <OfflineBanner />
      <OfflineSync />
      <header className="px-5 pt-6 pb-3 max-w-[720px] mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt=""
              className="h-10 w-auto flex-shrink-0"
              style={{ mixBlendMode: "multiply" }}
            />
            <div className="leading-none">
              <p className="font-serif text-[1.1rem] text-[#2d3820] leading-tight tracking-tight">KY Farms</p>
              <p className="text-[9px] uppercase tracking-[0.22em] text-[#3d4a2a]/50 font-semibold mt-0.5">Field Journal</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {firstName && (
              <span className="text-sm text-[#3d4a2a]/60 font-medium">{firstName}</span>
            )}
            <FarmSettings userName={userName} farmId={membership.farm_id} farmName={farmName} />
          </div>
        </div>
      </header>

      <main className="max-w-[720px] mx-auto px-5 pb-32">
        {children}
      </main>

      <BottomNav />
    </div>
    </CurrencyProvider>
    </LanguageProvider>
  );
}
