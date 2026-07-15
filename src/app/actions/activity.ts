"use server";

import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";
import { canViewActivityLog } from "@/lib/permissions";

export async function listActivity(filters?: { userId?: string; action?: string }) {
  const actor = await requireCurrentUser();
  if (!canViewActivityLog(actor.role)) return [];

  return prisma.employeeActivity.findMany({
    where: {
      userId: filters?.userId || undefined,
      action: filters?.action || undefined,
    },
    include: { user: { select: { name: true, email: true, avatarColor: true } } },
    orderBy: { createdAt: "desc" },
    take: 300,
  });
}
