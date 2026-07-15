"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";

const profileSchema = z.object({
  name: z.string().min(2, "Введите имя").max(60),
});

export async function updateProfile(input: { name: string }) {
  const userId = await requireUserId();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Некорректные данные" };
  }

  await prisma.user.update({ where: { id: userId }, data: { name: parsed.data.name } });

  revalidatePath("/settings");
  return { success: true as const };
}
