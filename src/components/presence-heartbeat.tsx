"use client";

import { useEffect } from "react";
import { useSession } from "next-auth/react";
import { heartbeat } from "@/app/actions/employees";

/** Pings the server every few seconds while the tab is open so other users see accurate online/offline status. */
export function PresenceHeartbeat() {
  const { data: session, status } = useSession();
  const isBlocked = (session as unknown as { blocked?: boolean } | null)?.blocked;

  useEffect(() => {
    if (status !== "authenticated" || isBlocked) return;

    let cancelled = false;
    const ping = () => {
      if (!cancelled) heartbeat().catch(() => {});
    };

    ping();
    const interval = setInterval(ping, 20_000);

    function handleVisibility() {
      if (document.visibilityState === "visible") ping();
    }
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [status, isBlocked]);

  return null;
}
