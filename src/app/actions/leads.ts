"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { projectVisibilityWhere } from "@/lib/project-scope";
import { addLeadsSchema, type AddLeadsInput } from "@/lib/validations";

export async function addLeads(input: AddLeadsInput) {
  const actor = await requireCurrentUser();
  const parsed = addLeadsSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Некорректные данные" };
  }

  const project = await prisma.project.findFirst({
    where: { id: parsed.data.projectId, ...projectVisibilityWhere(actor.id, actor.role) },
  });
  if (!project) return { success: false as const, error: "Проект не найден или недоступен" };

  const revenue = project.pricePerLead * parsed.data.quantity;

  const [, updatedProject] = await prisma.$transaction([
    prisma.leadEntry.create({
      data: {
        projectId: project.id,
        quantity: parsed.data.quantity,
        revenue,
      },
    }),
    prisma.project.update({
      where: { id: project.id },
      data: {
        totalLeads: { increment: parsed.data.quantity },
        totalRevenue: { increment: revenue },
      },
    }),
  ]);

  await logActivity(actor.id, "LEADS_ADD", `+${parsed.data.quantity} лидов в «${project.name}» (+${revenue.toFixed(2)}$)`);

  revalidatePath("/dashboard");
  revalidatePath(`/projects/${project.id}`);
  revalidatePath("/analytics");

  return { success: true as const, project: updatedProject, revenue };
}

export async function getProjectHistory(projectId: string) {
  const actor = await requireCurrentUser();
  const project = await prisma.project.findFirst({
    where: { id: projectId, ...projectVisibilityWhere(actor.id, actor.role) },
  });
  if (!project) return [];

  return prisma.leadEntry.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
  });
}
