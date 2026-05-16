"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { countQueue, flushQueue } from "@/lib/offlineQueue";
import { RefreshCw, CheckCircle2, Clock } from "lucide-react";

type State = "idle" | "pending" | "syncing" | "done" | "error";

export function OfflineSync() {
  const [state, setState] = useState<State>("idle");
  const [count, setCount] = useState(0);
  const supabase = createClient();

  const refresh = useCallback(async () => {
    const n = await countQueue();
    setCount(n);
    setState(n > 0 ? "pending" : "idle");
  }, []);

  const flush = useCallback(async () => {
    const n = await countQueue();
    if (n === 0) return;
    setState("syncing");
    const { synced, failed } = await flushQueue(supabase);
    setCount(failed);
    setState(failed === 0 ? "done" : "error");
    if (synced > 0) setTimeout(() => window.location.reload(), 1200);
    else setTimeout(() => setState(failed > 0 ? "pending" : "idle"), 3000);
  }, [supabase]);

  useEffect(() => {
    refresh();
    const onOnline = () => flush();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [refresh, flush]);

  if (state === "idle") return null;

  const banners: Record<State, { bg: string; border: string; icon: React.ReactNode; text: string } | null> = {
    idle: null,
    pending: {
      bg: "bg-[#c9952b]/10", border: "border-[#c9952b]/20",
      icon: <Clock size={13} className="text-[#c9952b] flex-shrink-0" />,
      text: `${count} record${count !== 1 ? "s" : ""} saved locally — will sync when online`,
    },
    syncing: {
      bg: "bg-[#c9952b]/12", border: "border-[#c9952b]/25",
      icon: <RefreshCw size={13} className="text-[#c9952b] animate-spin flex-shrink-0" />,
      text: "Syncing your saved records…",
    },
    done: {
      bg: "bg-[#6b8c3a]/10", border: "border-[#6b8c3a]/20",
      icon: <CheckCircle2 size={13} className="text-[#6b8c3a] flex-shrink-0" />,
      text: "All records synced",
    },
    error: {
      bg: "bg-[#c9952b]/10", border: "border-[#c9952b]/20",
      icon: <Clock size={13} className="text-[#c9952b] flex-shrink-0" />,
      text: `${count} record${count !== 1 ? "s" : ""} still pending — will retry when online`,
    },
  };

  const b = banners[state];
  if (!b) return null;

  return (
    <div className={`flex items-center justify-center gap-2 px-4 py-2 border-b ${b.bg} ${b.border}`}>
      {b.icon}
      <p className="text-xs text-[#3d4a2a]/70 font-medium">{b.text}</p>
    </div>
  );
}
