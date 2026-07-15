"use server";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

interface BackupPayload {
  version: 1;
  exportedAt: string;
  projects: Array<{
    name: string;
    client: string;
    pricePerLead: number;
    status: string;
    startDate: string;
    notes: string | null;
    color: string;
    isFavorite: boolean;
    totalLeads: number;
    totalRevenue: number;
    createdAt: string;
    tags: string[];
    leadEntries: Array<{ quantity: number; revenue: number; createdAt: string }>;
  }>;
}

export async function exportBackup(): Promise<BackupPayload> {
  const userId = await requireUserId();
  const projects = await prisma.project.findMany({
    where: { userId },
    include: { tags: true, leadEntries: true },
  });

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    projects: projects.map((p) => ({
      name: p.name,
      client: p.client,
      pricePerLead: p.pricePerLead,
      status: p.status,
      startDate: p.startDate.toISOString(),
      notes: p.notes,
      color: p.color,
      isFavorite: p.isFavorite,
      totalLeads: p.totalLeads,
      totalRevenue: p.totalRevenue,
      createdAt: p.createdAt.toISOString(),
      tags: p.tags.map((t) => t.label),
      leadEntries: p.leadEntries.map((e) => ({
        quantity: e.quantity,
        revenue: e.revenue,
        createdAt: e.createdAt.toISOString(),
      })),
    })),
  };
}

export async function importBackup(payload: BackupPayload) {
  const userId = await requireUserId();

  if (!payload || payload.version !== 1 || !Array.isArray(payload.projects)) {
    return { success: false as const, error: "Некорректный формат файла резервной копии" };
  }

  let imported = 0;

  for (const p of payload.projects) {
    if (!p.name || !p.client || typeof p.pricePerLead !== "number") continue;

    await prisma.project.create({
      data: {
        name: p.name,
        client: p.client,
        pricePerLead: p.pricePerLead,
        status: (p.status as "ACTIVE" | "PAUSED" | "COMPLETED") ?? "ACTIVE",
        startDate: p.startDate ? new Date(p.startDate) : new Date(),
        notes: p.notes ?? null,
        color: p.color ?? "#4F7CFF",
        isFavorite: !!p.isFavorite,
        totalLeads: p.totalLeads ?? 0,
        totalRevenue: p.totalRevenue ?? 0,
        userId,
        tags: { create: (p.tags ?? []).map((label) => ({ label })) },
        leadEntries: {
          create: (p.leadEntries ?? []).map((e) => ({
            quantity: e.quantity,
            revenue: e.revenue,
            createdAt: e.createdAt ? new Date(e.createdAt) : new Date(),
          })),
        },
      },
    });
    imported += 1;
  }

  return { success: true as const, imported };
}
