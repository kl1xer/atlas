"use client";

import { useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";

/** Watches the session and immediately signs the user out if their account gets blocked,
 * instead of leaving a "blocked" session alive that keeps polling and erroring in the background. */
export function BlockedGuard() {
  const { data: session, status } = useSession();
  const handled = useRef(false);

  useEffect(() => {
    if (status !== "authenticated" || handled.current) return;
    const isBlocked = (session as unknown as { blocked?: boolean } | null)?.blocked;
    if (isBlocked) {
      handled.current = true;
      signOut({ callbackUrl: "/login?blocked=1" });
    }
  }, [session, status]);

  return null;
}
