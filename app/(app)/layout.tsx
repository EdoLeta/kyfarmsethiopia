import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { FarmSettings } from "@/components/FarmSettings";
import { CurrencyProvider } from "@/lib/CurrencyContext";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: membership } = await supabase
    .from("farm_members")
    .select("farm_id, farms(id, name)")
    .eq("user_id", user.id)
    .single();

  if (!membership) redirect("/setup");

  const farmRaw = Array.isArray(membership.farms) ? membership.farms[0] : membership.farms;
  const farm = farmRaw as { id: string; name: string } | null;

  return (
    <CurrencyProvider>
    <div className="min-h-dvh">
      <header className="px-5 pt-6 pb-3 max-w-[720px] mx-auto">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="KY Farms"
              className="h-10 w-auto"
              style={{ mixBlendMode: "multiply" }}
            />
          </div>
          {farm && <FarmSettings farm={farm} />}
        </div>
      </header>

      <main className="max-w-[720px] mx-auto px-5 pb-32">
        {children}
      </main>

      <BottomNav />
    </div>
    </CurrencyProvider>
  );
}
