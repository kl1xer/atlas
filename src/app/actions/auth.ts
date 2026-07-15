"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { registerSchema, type RegisterInput } from "@/lib/validations";
import { isRole } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";

export async function hasAnyUsers() {
  const count = await prisma.user.count();
  return count > 0;
}

export async function checkInviteToken(token: string) {
  if (!token) return { valid: false as const };
  const invite = await prisma.invite.findUnique({ where: { token } });
  if (!invite || invite.usedAt) return { valid: false as const };
  return { valid: true as const, email: invite.email, role: invite.role };
}

/**
 * Registration rules for the shared-workspace model:
 * - The very first person to ever register becomes the OWNER automatically
 *   (there is no team yet, so nobody could have invited them).
 * - Everyone after that needs a valid, unused invite link created by an
 *   Owner/Admin from the Employees page. The invite fixes the email + role.
 */
export async function registerUser(input: RegisterInput & { inviteToken?: string }) {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false as const, error: parsed.error.issues[0]?.message ?? "Некорректные данные" };
  }

  const email = parsed.data.email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { success: false as const, error: "Пользователь с таким email уже существует" };
  }

  const userCount = await prisma.user.count();
  const hashed = await bcrypt.hash(parsed.data.password, 10);

  if (userCount === 0) {
    const user = await prisma.user.create({
      data: { name: parsed.data.name, email, password: hashed, role: "OWNER" },
    });
    await logActivity(user.id, "REGISTER", `Регистрация владельца агентства (${email})`);
    return { success: true as const };
  }

  const token = input.inviteToken;
  if (!token) {
    return {
      success: false as const,
      error: "Регистрация возможна только по приглашению. Обратитесь к владельцу или администратору агентства.",
    };
  }

  const invite = await prisma.invite.findUnique({ where: { token } });
  if (!invite || invite.usedAt) {
    return { success: false as const, error: "Приглашение недействительно или уже использовано" };
  }
  if (invite.email.toLowerCase() !== email) {
    return { success: false as const, error: "Это приглашение выдано для другого email" };
  }

  const role = isRole(invite.role) ? invite.role : "EMPLOYEE";

  const user = await prisma.user.create({
    data: { name: parsed.data.name, email, password: hashed, role },
  });
  await prisma.invite.update({ where: { id: invite.id }, data: { usedAt: new Date() } });
  await logActivity(user.id, "REGISTER", `Регистрация по приглашению (${email}, роль ${role})`);

  return { success: true as const };
}
