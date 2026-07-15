"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { canManageClients } from "@/lib/permissions";
import { projectVisibilityWhere } from "@/lib/project-scope";

export interface ClientInput {
  company: string;
  contactName?: string;
  telegram?: string;
  discord?: string;
  email?: string;
  country?: string;
  currency?: string;
  notes?: string;
}

export async function listClients() {
  const actor = await requireCurrentUser();

  const clients = await prisma.client.findMany({
    include: {
      projects: { select: { id: true, name: true, totalRevenue: true } },
      payments: true,
    },
    orderBy: { createdAt: "desc" },
  });

  // Manager/Employee only see clients tied to projects they can access
  const visibleProjectIds =
    actor.role === "OWNER" || actor.role === "ADMIN"
      ? null
      : new Set(
          (
            await prisma.project.findMany({
              where: projectVisibilityWhere(actor.id, actor.role),
              select: { id: true },
            })
          ).map((p) => p.id)
        );

  return clients
    .filter((c) => !visibleProjectIds || c.projects.some((p) => visibleProjectIds.has(p.id)))
    .map((c) => {
      const totalRevenue = c.projects.reduce((sum, p) => sum + p.totalRevenue, 0);
      const totalPaid = c.payments.reduce((sum, p) => sum + p.amount, 0);
      return {
        id: c.id,
        company: c.company,
        contactName: c.contactName,
        telegram: c.telegram,
        discord: c.discord,
        email: c.email,
        country: c.country,
        currency: c.currency,
        notes: c.notes,
        createdAt: c.createdAt,
        projectCount: c.projects.length,
        totalRevenue,
        totalPaid,
        debt: Math.max(0, totalRevenue - totalPaid),
      };
    });
}

export async function getClientDetail(clientId: string) {
  await requireCurrentUser();

  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      projects: { select: { id: true, name: true, status: true, totalRevenue: true, totalLeads: true, color: true } },
      payments: { orderBy: { paidAt: "desc" } },
    },
  });
  if (!client) return null;

  const totalRevenue = client.projects.reduce((sum, p) => sum + p.totalRevenue, 0);
  const totalPaid = client.payments.reduce((sum, p) => sum + p.amount, 0);

  return { ...client, totalRevenue, totalPaid, debt: Math.max(0, totalRevenue - totalPaid) };
}

export async function createClient(input: ClientInput) {
  const actor = await requireCurrentUser();
  if (!canManageClients(actor.role)) return { success: false as const, error: "Недостаточно прав" };
  if (!input.company.trim()) return { success: false as const, error: "Введите название компании" };

  const client = await prisma.client.create({
    data: {
      company: input.company,
      contactName: input.contactName || null,
      telegram: input.telegram || null,
      discord: input.discord || null,
      email: input.email || null,
      country: input.country || null,
      currency: input.currency || "USD",
      notes: input.notes || null,
      userId: actor.id,
    },
  });

  await logActivity(actor.id, "CLIENT_CREATE", `Клиент «${client.company}»`);
  revalidatePath("/clients");
  return { success: true as const, clientId: client.id };
}

export async function updateClient(id: string, input: ClientInput) {
  const actor = await requireCurrentUser();
  if (!canManageClients(actor.role)) return { success: false as const, error: "Недостаточно прав" };

  const client = await prisma.client.update({
    where: { id },
    data: {
      company: input.company,
      contactName: input.contactName || null,
      telegram: input.telegram || null,
      discord: input.discord || null,
      email: input.email || null,
      country: input.country || null,
      currency: input.currency || "USD",
      notes: input.notes || null,
    },
  });

  await logActivity(actor.id, "CLIENT_UPDATE", `Клиент «${client.company}»`);
  revalidatePath("/clients");
  return { success: true as const };
}

export async function deleteClient(id: string) {
  const actor = await requireCurrentUser();
  if (!canManageClients(actor.role)) return { success: false as const, error: "Недостаточно прав" };

  const client = await prisma.client.findUnique({ where: { id } });
  if (!client) return { success: false as const, error: "Клиент не найден" };

  await prisma.client.delete({ where: { id } });
  await logActivity(actor.id, "CLIENT_DELETE", `Клиент «${client.company}»`);
  revalidatePath("/clients");
  return { success: true as const };
}

export async function addClientPayment(clientId: string, amount: number, note?: string) {
  const actor = await requireCurrentUser();
  if (!canManageClients(actor.role)) return { success: false as const, error: "Недостаточно прав" };
  if (amount <= 0) return { success: false as const, error: "Сумма должна быть больше нуля" };

  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client) return { success: false as const, error: "Клиент не найден" };

  await prisma.clientPayment.create({ data: { clientId, amount, note: note || null } });
  await logActivity(actor.id, "CLIENT_PAYMENT", `Платёж ${amount} ${client.currency} от «${client.company}»`);

  revalidatePath("/clients");
  return { success: true as const };
}

export async function deleteClientPayment(id: string) {
  const actor = await requireCurrentUser();
  if (!canManageClients(actor.role)) return { success: false as const, error: "Недостаточно прав" };
  await prisma.clientPayment.delete({ where: { id } });
  revalidatePath("/clients");
  return { success: true as const };
}

export async function listUnlinkedProjectsForClient() {
  const actor = await requireCurrentUser();
  return prisma.project.findMany({
    where: projectVisibilityWhere(actor.id, actor.role),
    select: { id: true, name: true, clientId: true },
    orderBy: { name: "asc" },
  });
}

export async function linkProjectToClient(projectId: string, clientId: string | null) {
  const actor = await requireCurrentUser();
  if (!canManageClients(actor.role)) return { success: false as const, error: "Недостаточно прав" };

  await prisma.project.update({ where: { id: projectId }, data: { clientId } });
  revalidatePath("/clients");
  revalidatePath(`/projects/${projectId}`);
  return { success: true as const };
}
