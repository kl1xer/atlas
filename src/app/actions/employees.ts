"use server";

import crypto from "crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentUserSafe, requireCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import {
  canManageUsers,
  canActOnUser,
  canAssignMembers,
  isRole,
  type Role,
} from "@/lib/permissions";
import { isOnline } from "@/lib/utils";

export async function listEmployees() {
  const actor = await requireCurrentUser();

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { projects: true, projectMemberships: true } },
    },
  });

  return users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    avatarUrl: u.avatarUrl,
    avatarColor: u.avatarColor,
    role: (isRole(u.role) ? u.role : "EMPLOYEE") as Role,
    isBlocked: u.isBlocked,
    createdAt: u.createdAt,
    lastSeenAt: u.lastSeenAt,
    isOnline: isOnline(u.lastSeenAt),
    projectCount: u._count.projects + u._count.projectMemberships,
    isSelf: u.id === actor.id,
  }));
}

export async function heartbeat() {
  const actor = await getCurrentUserSafe();
  if (!actor) return { success: false as const };
  await prisma.user.update({ where: { id: actor.id }, data: { lastSeenAt: new Date() } });
  return { success: true as const };
}

export async function inviteEmployee(input: { email: string; role: Role }) {
  const actor = await requireCurrentUser();
  if (!canManageUsers(actor.role)) {
    return { success: false as const, error: "Недостаточно прав для приглашения сотрудников" };
  }
  if (input.role === "OWNER") {
    return { success: false as const, error: "Роль владельца нельзя назначить через приглашение" };
  }
  if (actor.role === "ADMIN" && input.role === "ADMIN") {
    return { success: false as const, error: "Администратор не может приглашать других администраторов" };
  }

  const email = input.email.trim().toLowerCase();
  if (!email.includes("@")) {
    return { success: false as const, error: "Введите корректный email" };
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return { success: false as const, error: "Пользователь с таким email уже зарегистрирован" };
  }

  const existingInvite = await prisma.invite.findFirst({ where: { email, usedAt: null } });
  if (existingInvite) {
    await prisma.invite.delete({ where: { id: existingInvite.id } });
  }

  const token = crypto.randomBytes(24).toString("hex");
  await prisma.invite.create({
    data: { email, role: input.role, token, invitedById: actor.id },
  });

  await logActivity(actor.id, "USER_INVITE", `Приглашение отправлено на ${email} (роль ${input.role})`);

  revalidatePath("/employees");
  return { success: true as const, token };
}

export async function listInvites() {
  const actor = await requireCurrentUser();
  if (!canManageUsers(actor.role)) return [];

  return prisma.invite.findMany({
    where: { usedAt: null },
    orderBy: { createdAt: "desc" },
  });
}

export async function revokeInvite(inviteId: string) {
  const actor = await requireCurrentUser();
  if (!canManageUsers(actor.role)) {
    return { success: false as const, error: "Недостаточно прав" };
  }
  await prisma.invite.delete({ where: { id: inviteId } });
  revalidatePath("/employees");
  return { success: true as const };
}

export async function updateUserRole(userId: string, role: Role) {
  const actor = await requireCurrentUser();
  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { success: false as const, error: "Пользователь не найден" };

  const targetRole = (isRole(target.role) ? target.role : "EMPLOYEE") as Role;
  if (!canActOnUser(actor.role, targetRole)) {
    return { success: false as const, error: "Недостаточно прав для изменения этого пользователя" };
  }
  if (role === "OWNER") {
    return { success: false as const, error: "Роль владельца нельзя назначить вручную" };
  }
  if (actor.role === "ADMIN" && role === "ADMIN") {
    return { success: false as const, error: "Администратор не может назначать других администраторов" };
  }

  await prisma.user.update({ where: { id: userId }, data: { role } });
  await logActivity(actor.id, "ROLE_CHANGE", `Роль пользователя ${target.email} изменена на ${role}`);

  revalidatePath("/employees");
  return { success: true as const };
}

export async function setUserBlocked(userId: string, blocked: boolean) {
  const actor = await requireCurrentUser();
  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { success: false as const, error: "Пользователь не найден" };

  const targetRole = (isRole(target.role) ? target.role : "EMPLOYEE") as Role;
  if (!canActOnUser(actor.role, targetRole)) {
    return { success: false as const, error: "Недостаточно прав" };
  }
  if (target.id === actor.id) {
    return { success: false as const, error: "Нельзя заблокировать самого себя" };
  }

  await prisma.user.update({ where: { id: userId }, data: { isBlocked: blocked } });
  await logActivity(actor.id, blocked ? "USER_BLOCK" : "USER_UNBLOCK", `${target.email}`);

  revalidatePath("/employees");
  return { success: true as const };
}

export async function deleteUser(userId: string) {
  const actor = await requireCurrentUser();
  const target = await prisma.user.findUnique({ where: { id: userId } });
  if (!target) return { success: false as const, error: "Пользователь не найден" };

  const targetRole = (isRole(target.role) ? target.role : "EMPLOYEE") as Role;
  if (!canActOnUser(actor.role, targetRole)) {
    return { success: false as const, error: "Недостаточно прав" };
  }
  if (target.id === actor.id) {
    return { success: false as const, error: "Нельзя удалить самого себя" };
  }

  await prisma.user.delete({ where: { id: userId } });
  await logActivity(actor.id, "USER_DELETE", `${target.email}`);

  revalidatePath("/employees");
  revalidatePath("/dashboard");
  return { success: true as const };
}

export async function listAssignableUsers() {
  await requireCurrentUser();
  return prisma.user.findMany({
    where: { isBlocked: false },
    select: { id: true, name: true, email: true, role: true, avatarColor: true },
    orderBy: { name: "asc" },
  });
}

export async function getProjectMembers(projectId: string) {
  await requireCurrentUser();
  const members = await prisma.projectMember.findMany({
    where: { projectId },
    include: { user: { select: { id: true, name: true, email: true, avatarColor: true } } },
  });
  return members.map((m) => m.user);
}

export async function assignProjectMembers(projectId: string, userIds: string[]) {
  const actor = await requireCurrentUser();
  if (!canAssignMembers(actor.role)) {
    return { success: false as const, error: "Недостаточно прав для назначения сотрудников" };
  }

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) return { success: false as const, error: "Проект не найден" };

  await prisma.$transaction([
    prisma.projectMember.deleteMany({ where: { projectId } }),
    prisma.projectMember.createMany({
      data: userIds.map((userId) => ({ projectId, userId })),
      skipDuplicates: true,
    }),
  ]);

  await logActivity(actor.id, "MEMBER_ASSIGN", `Проект «${project.name}»: назначено ${userIds.length} сотрудников`);

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/dashboard");
  revalidatePath("/employees");
  return { success: true as const };
}
