import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function timeAgo(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);
  const intervals: [number, string][] = [
    [31536000, "year"],
    [2592000, "month"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ];
  for (const [secs, label] of intervals) {
    const count = Math.floor(seconds / secs);
    if (count >= 1) return `${count} ${label}${count > 1 ? "s" : ""} ago`;
  }
  return "just now";
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

// --- Presence -------------------------------------------------------------

/** A user counts as online if their last heartbeat was within this window. */
export const ONLINE_THRESHOLD_MS = 45_000;

export function isOnline(lastSeenAt: Date | string): boolean {
  const d = typeof lastSeenAt === "string" ? new Date(lastSeenAt) : lastSeenAt;
  return Date.now() - d.getTime() < ONLINE_THRESHOLD_MS;
}

function isSameCalendarDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "Был в сети 5 минут назад" / "Был в сети вчера в 18:30" / "Был в сети 2 янв в 09:00" */
export function formatLastSeen(lastSeenAt: Date | string): string {
  const d = typeof lastSeenAt === "string" ? new Date(lastSeenAt) : lastSeenAt;
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return "Был(а) в сети только что";
  if (diffMin < 60) return `Был(а) в сети ${diffMin} ${pluralizeMinutes(diffMin)} назад`;

  const diffHours = Math.floor(diffMin / 60);
  if (isSameCalendarDay(d, now)) {
    return `Был(а) в сети сегодня в ${formatTime(d)}`;
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (isSameCalendarDay(d, yesterday)) {
    return `Был(а) в сети вчера в ${formatTime(d)}`;
  }

  if (diffHours < 24 * 7) {
    return `Был(а) в сети ${formatDate(d)} в ${formatTime(d)}`;
  }

  return `Был(а) в сети ${formatDate(d)}`;
}

function formatTime(d: Date): string {
  return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(d);
}

function pluralizeMinutes(n: number): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return "минуту";
  if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return "минуты";
  return "минут";
}
