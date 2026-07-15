"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { projectVisibilityWhere } from "@/lib/project-scope";
import type { Role } from "@/lib/permissions";

const MAX_ATTACHMENT_SIZE = 8 * 1024 * 1024;

async function assertProjectVisible(projectId: string, userId: string, role: Role) {
  return prisma.project.findFirst({
    where: { id: projectId, ...projectVisibilityWhere(userId, role) },
  });
}

export async function listProjectTasks(projectId: string) {
  const actor = await requireCurrentUser();
  const project = await assertProjectVisible(projectId, actor.id, actor.role);
  if (!project) return [];

  return prisma.task.findMany({
    where: { projectId },
    include: {
      assignee: { select: { id: true, name: true, avatarColor: true } },
      checklistItems: { orderBy: { position: "asc" } },
      attachments: true,
      comments: { include: { user: { select: { name: true, avatarColor: true } } }, orderBy: { createdAt: "asc" } },
    },
    orderBy: [{ status: "asc" }, { deadline: "asc" }],
  });
}

export async function createTask(input: {
  projectId: string;
  title: string;
  description?: string;
  deadline?: Date;
  assigneeId?: string;
  checklist?: string[];
}) {
  const actor = await requireCurrentUser();
  if (!input.title.trim()) return { success: false as const, error: "Введите название задачи" };

  const project = await assertProjectVisible(input.projectId, actor.id, actor.role);
  if (!project) return { success: false as const, error: "Проект не найден или недоступен" };

  const task = await prisma.task.create({
    data: {
      projectId: input.projectId,
      title: input.title,
      description: input.description || null,
      deadline: input.deadline || null,
      assigneeId: input.assigneeId || null,
      checklistItems: {
        create: (input.checklist ?? []).filter(Boolean).map((label, i) => ({ label, position: i })),
      },
    },
  });

  await logActivity(actor.id, "TASK_CREATE", `Задача «${task.title}» в проекте «${project.name}»`);
  revalidatePath(`/projects/${input.projectId}`);
  revalidatePath("/calendar");
  return { success: true as const, taskId: task.id };
}

export async function updateTask(
  taskId: string,
  input: { title?: string; description?: string; status?: string; deadline?: Date | null; assigneeId?: string | null }
) {
  const actor = await requireCurrentUser();
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return { success: false as const, error: "Задача не найдена" };

  const project = await assertProjectVisible(task.projectId, actor.id, actor.role);
  if (!project) return { success: false as const, error: "Недостаточно прав" };

  await prisma.task.update({
    where: { id: taskId },
    data: {
      title: input.title,
      description: input.description,
      status: input.status,
      deadline: input.deadline,
      assigneeId: input.assigneeId,
    },
  });

  await logActivity(actor.id, "TASK_UPDATE", `Задача «${task.title}»`);
  revalidatePath(`/projects/${task.projectId}`);
  revalidatePath("/calendar");
  return { success: true as const };
}

export async function deleteTask(taskId: string) {
  const actor = await requireCurrentUser();
  const task = await prisma.task.findUnique({ where: { id: taskId } });
  if (!task) return { success: false as const, error: "Задача не найдена" };

  const project = await assertProjectVisible(task.projectId, actor.id, actor.role);
  if (!project) return { success: false as const, error: "Недостаточно прав" };

  await prisma.task.delete({ where: { id: taskId } });
  await logActivity(actor.id, "TASK_DELETE", `Задача «${task.title}»`);
  revalidatePath(`/projects/${task.projectId}`);
  revalidatePath("/calendar");
  return { success: true as const };
}

export async function addChecklistItem(taskId: string, label: string) {
  await requireCurrentUser();
  if (!label.trim()) return { success: false as const, error: "Введите текст пункта" };

  const count = await prisma.taskChecklistItem.count({ where: { taskId } });
  await prisma.taskChecklistItem.create({ data: { taskId, label, position: count } });
  revalidatePath("/projects");
  return { success: true as const };
}

export async function toggleChecklistItem(itemId: string) {
  await requireCurrentUser();
  const item = await prisma.taskChecklistItem.findUnique({ where: { id: itemId } });
  if (!item) return { success: false as const, error: "Пункт не найден" };

  await prisma.taskChecklistItem.update({ where: { id: itemId }, data: { isDone: !item.isDone } });
  return { success: true as const };
}

export async function deleteChecklistItem(itemId: string) {
  await requireCurrentUser();
  await prisma.taskChecklistItem.delete({ where: { id: itemId } });
  return { success: true as const };
}

export async function addTaskComment(taskId: string, content: string) {
  const actor = await requireCurrentUser();
  if (!content.trim()) return { success: false as const, error: "Введите комментарий" };

  await prisma.taskComment.create({ data: { taskId, userId: actor.id, content } });
  return { success: true as const };
}

export async function attachTaskFile(input: {
  taskId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  dataUrl: string;
}) {
  const actor = await requireCurrentUser();
  if (input.fileSize > MAX_ATTACHMENT_SIZE) {
    return { success: false as const, error: "Файл слишком большой (максимум 8MB)" };
  }

  const task = await prisma.task.findUnique({ where: { id: input.taskId } });
  if (!task) return { success: false as const, error: "Задача не найдена" };

  await prisma.taskAttachment.create({
    data: {
      taskId: input.taskId,
      fileName: input.fileName,
      fileType: input.fileType,
      fileSize: input.fileSize,
      dataUrl: input.dataUrl,
    },
  });

  await logActivity(actor.id, "FILE_SEND", `Файл «${input.fileName}» в задачу «${task.title}»`);
  return { success: true as const };
}

export async function deleteTaskAttachment(attachmentId: string) {
  await requireCurrentUser();
  await prisma.taskAttachment.delete({ where: { id: attachmentId } });
  return { success: true as const };
}
