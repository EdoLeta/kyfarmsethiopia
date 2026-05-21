"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (!offline) return null;

  return (
    <div className="flex items-center justify-center gap-2 px-4 py-2 bg-[#2F3A28]/10 border-b border-[#2F3A28]/15">
      <WifiOff size={13} className="text-[#2F3A28]/60 flex-shrink-0" />
      <p className="text-xs text-[#2F3A28]/70 font-medium">
        You&rsquo;re offline — showing last saved data
      </p>
    </div>
  );
}
