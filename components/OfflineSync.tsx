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
      bg: "bg-[#C99613]/10", border: "border-[#C99613]/20",
      icon: <Clock size={13} className="text-[#C99613] flex-shrink-0" />,
      text: `${count} record${count !== 1 ? "s" : ""} saved locally — will sync when online`,
    },
    syncing: {
      bg: "bg-[#C99613]/12", border: "border-[#C99613]/25",
      icon: <RefreshCw size={13} className="text-[#C99613] animate-spin flex-shrink-0" />,
      text: "Syncing your saved records…",
    },
    done: {
      bg: "bg-[#5F8D34]/10", border: "border-[#5F8D34]/20",
      icon: <CheckCircle2 size={13} className="text-[#5F8D34] flex-shrink-0" />,
      text: "All records synced",
    },
    error: {
      bg: "bg-[#C99613]/10", border: "border-[#C99613]/20",
      icon: <Clock size={13} className="text-[#C99613] flex-shrink-0" />,
      text: `${count} record${count !== 1 ? "s" : ""} still pending — will retry when online`,
    },
  };

  const b = banners[state];
  if (!b) return null;

  return (
    <div className={`flex items-center justify-center gap-2 px-4 py-2 border-b ${b.bg} ${b.border}`}>
      {b.icon}
      <p className="text-xs text-[#2F3A28]/70 font-medium">{b.text}</p>
    </div>
  );
}
