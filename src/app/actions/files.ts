"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { projectVisibilityWhere } from "@/lib/project-scope";

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB, base64 stored inline in SQLite

export async function attachFile(input: {
  projectId: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  dataUrl: string;
}) {
  const actor = await requireCurrentUser();

  if (input.fileSize > MAX_FILE_SIZE) {
    return { success: false as const, error: "Файл слишком большой (максимум 4MB)" };
  }

  const project = await prisma.project.findFirst({
    where: { id: input.projectId, ...projectVisibilityWhere(actor.id, actor.role) },
  });
  if (!project) return { success: false as const, error: "Проект не найден или недоступен" };

  const file = await prisma.projectFile.create({
    data: {
      projectId: input.projectId,
      fileName: input.fileName,
      fileType: input.fileType,
      fileSize: input.fileSize,
      dataUrl: input.dataUrl,
    },
  });

  await logActivity(actor.id, "FILE_SEND", `Файл «${input.fileName}» в проект «${project.name}»`);

  revalidatePath(`/projects/${input.projectId}`);
  return { success: true as const, file };
}

export async function deleteFile(fileId: string, projectId: string) {
  const actor = await requireCurrentUser();
  const project = await prisma.project.findFirst({
    where: { id: projectId, ...projectVisibilityWhere(actor.id, actor.role) },
  });
  if (!project) return { success: false as const, error: "Проект не найден или недоступен" };

  await prisma.projectFile.delete({ where: { id: fileId } });

  revalidatePath(`/projects/${projectId}`);
  return { success: true as const };
}
