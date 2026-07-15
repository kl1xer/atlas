"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { canCreateProject, canEditProjectDetails, canDeleteProject } from "@/lib/permissions";
import { projectVisibilityWhere } from "@/lib/project-scope";
import { createProjectSchema, updateProjectSchema, type CreateProjectInput, type UpdateProjectInput } from "@/lib/validations";

export async function createProject(input: CreateProjectInput) {
  const actor = await requireCurrentUser();
  if (!canCreateProject(actor.role)) {
    return { success: false as const, error: "Недостаточно прав для создания проектов" };
  }

  const parsed = createProjectSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Некорректные данные" };
  }

  const { tags, ...data } = parsed.data;

  const project = await prisma.project.create({
    data: {
      ...data,
      notes: data.notes || null,
      userId: actor.id,
      tags: {
        create: (tags ?? []).filter(Boolean).map((label) => ({ label })),
      },
    },
  });

  await logActivity(actor.id, "PROJECT_CREATE", `Проект «${project.name}» (${project.client})`);

  revalidatePath("/dashboard");
  return { success: true as const, project };
}

export async function updateProject(input: UpdateProjectInput) {
  const actor = await requireCurrentUser();
  if (!canEditProjectDetails(actor.role)) {
    return { success: false as const, error: "Недостаточно прав для редактирования проектов" };
  }

  const parsed = updateProjectSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Некорректные данные" };
  }

  const { id, tags, ...data } = parsed.data;

  const existing = await prisma.project.findFirst({
    where: { id, ...projectVisibilityWhere(actor.id, actor.role) },
  });
  if (!existing) return { success: false as const, error: "Проект не найден или недоступен" };

  if (tags) {
    await prisma.projectTag.deleteMany({ where: { projectId: id } });
  }

  const project = await prisma.project.update({
    where: { id },
    data: {
      ...data,
      notes: data.notes ?? undefined,
      ...(tags ? { tags: { create: tags.filter(Boolean).map((label) => ({ label })) } } : {}),
    },
  });

  await logActivity(actor.id, "PROJECT_UPDATE", `Проект «${project.name}»`);

  revalidatePath("/dashboard");
  revalidatePath(`/projects/${id}`);
  return { success: true as const, project };
}

export async function deleteProject(id: string) {
  const actor = await requireCurrentUser();
  if (!canDeleteProject(actor.role)) {
    return { success: false as const, error: "Недостаточно прав для удаления проектов" };
  }

  const existing = await prisma.project.findFirst({
    where: { id, ...projectVisibilityWhere(actor.id, actor.role) },
  });
  if (!existing) return { success: false as const, error: "Проект не найден или недоступен" };

  await prisma.project.delete({ where: { id } });

  await logActivity(actor.id, "PROJECT_DELETE", `Проект «${existing.name}»`);

  revalidatePath("/dashboard");
  return { success: true as const };
}

export async function toggleFavorite(id: string) {
  const actor = await requireCurrentUser();

  const existing = await prisma.project.findFirst({
    where: { id, ...projectVisibilityWhere(actor.id, actor.role) },
  });
  if (!existing) return { success: false as const, error: "Проект не найден или недоступен" };

  const project = await prisma.project.update({
    where: { id },
    data: { isFavorite: !existing.isFavorite },
  });

  revalidatePath("/dashboard");
  return { success: true as const, project };
}
