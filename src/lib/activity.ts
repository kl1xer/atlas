// SERVER-ONLY module — uses next/headers, so this must never be imported
// from a Client Component. Client-safe label constants live in
// src/lib/activity-labels.ts instead.

import "server-only";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

export { ACTIVITY_LABELS } from "@/lib/activity-labels";

function parseDevice(userAgent: string): { device: string; browser: string } {
  const ua = userAgent.toLowerCase();
  let device = "Desktop";
  if (/mobile|android|iphone/.test(ua)) device = "Mobile";
  else if (/ipad|tablet/.test(ua)) device = "Tablet";

  let browser = "Unknown";
  if (ua.includes("edg/")) browser = "Edge";
  else if (ua.includes("chrome/") && !ua.includes("edg/")) browser = "Chrome";
  else if (ua.includes("firefox/")) browser = "Firefox";
  else if (ua.includes("safari/") && !ua.includes("chrome/")) browser = "Safari";
  else if (ua.includes("opr/") || ua.includes("opera")) browser = "Opera";

  return { device, browser };
}

/**
 * Records an entry in the audit trail (EmployeeActivity). Never throws —
 * a logging failure should never break the calling action.
 */
export async function logActivity(userId: string, action: string, meta?: string) {
  try {
    const headerList = headers();
    const userAgent = headerList.get("user-agent") ?? "";
    const forwardedFor = headerList.get("x-forwarded-for");
    const ip = forwardedFor?.split(",")[0]?.trim() ?? headerList.get("x-real-ip") ?? null;
    const { device, browser } = parseDevice(userAgent);

    await prisma.employeeActivity.create({
      data: { userId, action, meta, ip, device, browser },
    });
  } catch {
    // Swallow logging errors (e.g. called outside a request context)
  }
}
