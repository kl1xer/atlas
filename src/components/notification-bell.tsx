"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Bell, Volume2, VolumeX } from "lucide-react";
import { getUnreadTotal } from "@/app/actions/chat";
import { playNotificationSound } from "@/lib/notification-sound";
import { Button } from "@/components/ui/button";

const SOUND_PREF_KEY = "atlas-traffic:notification-sound";

export function NotificationBell() {
  const { data: session, status } = useSession();
  const isBlocked = (session as unknown as { blocked?: boolean } | null)?.blocked;
  const [count, setCount] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const previousCount = useRef(0);
  const isFirstLoad = useRef(true);

  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem(SOUND_PREF_KEY) : null;
    if (stored !== null) setSoundOn(stored === "1");
  }, []);

  useEffect(() => {
    if (status !== "authenticated" || isBlocked) return;

    let cancelled = false;
    async function poll() {
      try {
        const total = await getUnreadTotal();
        if (cancelled) return;
        if (!isFirstLoad.current && total > previousCount.current && soundOn) {
          playNotificationSound();
        }
        previousCount.current = total;
        isFirstLoad.current = false;
        setCount(total);
      } catch {
        // ignore transient errors
      }
    }

    poll();
    const interval = setInterval(poll, 8000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [status, isBlocked, soundOn]);

  function toggleSound() {
    setSoundOn((prev) => {
      const next = !prev;
      localStorage.setItem(SOUND_PREF_KEY, next ? "1" : "0");
      return next;
    });
  }

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" asChild className="relative" aria-label="Чат">
        <Link href="/chat">
          <Bell className="h-4 w-4" />
          {count > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
              {count > 99 ? "99+" : count}
            </span>
          )}
        </Link>
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleSound}
        aria-label={soundOn ? "Выключить звук уведомлений" : "Включить звук уведомлений"}
        title={soundOn ? "Звук уведомлений включён" : "Звук уведомлений выключен"}
      >
        {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 opacity-50" />}
      </Button>
    </div>
  );
}
