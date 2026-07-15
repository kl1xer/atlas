"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { canViewFinance, canManageFinance } from "@/lib/permissions";
import { projectVisibilityWhere } from "@/lib/project-scope";

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function startOfWeek(d: Date) {
  const x = startOfDay(d);
  const day = (x.getDay() + 6) % 7; // Monday = 0
  x.setDate(x.getDate() - day);
  return x;
}
function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export async function getFinanceSummary() {
  const actor = await requireCurrentUser();
  if (!canViewFinance(actor.role)) {
    return { allowed: false as const };
  }

  const [projects, expenses, payouts, leadEntries] = await Promise.all([
    prisma.project.findMany({ select: { id: true, name: true, color: true, totalRevenue: true } }),
    prisma.expense.findMany(),
    prisma.payout.findMany(),
    prisma.leadEntry.findMany({ select: { revenue: true, createdAt: true } }),
  ]);

  const totalRevenue = projects.reduce((sum, p) => sum + p.totalRevenue, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const totalPayouts = payouts.reduce((sum, p) => sum + p.amount, 0);
  const totalCosts = totalExpenses + totalPayouts;
  const netProfit = totalRevenue - totalCosts;

  const now = new Date();
  const dayStart = startOfDay(now);
  const weekStart = startOfWeek(now);
  const monthStart = startOfMonth(now);

  const sumSince = (since: Date) =>
    leadEntries.filter((e) => new Date(e.createdAt) >= since).reduce((sum, e) => sum + e.revenue, 0);

  const expensesByProject = new Map<string, number>();
  for (const e of expenses) {
    if (!e.projectId) continue;
    expensesByProject.set(e.projectId, (expensesByProject.get(e.projectId) ?? 0) + e.amount);
  }

  const projectRoi = projects.map((p) => {
    const spent = expensesByProject.get(p.id) ?? 0;
    const roi = spent > 0 ? ((p.totalRevenue - spent) / spent) * 100 : null;
    return { id: p.id, name: p.name, color: p.color, revenue: p.totalRevenue, spent, roi };
  });

  return {
    allowed: true as const,
    totalRevenue,
    totalExpenses,
    totalPayouts,
    totalCosts,
    netProfit,
    revenueToday: sumSince(dayStart),
    revenueWeek: sumSince(weekStart),
    revenueMonth: sumSince(monthStart),
    projectRoi: projectRoi.sort((a, b) => b.revenue - a.revenue),
  };
}

export async function listExpenses() {
  const actor = await requireCurrentUser();
  if (!canViewFinance(actor.role)) return [];

  return prisma.expense.findMany({
    include: { project: { select: { name: true } }, createdBy: { select: { name: true } } },
    orderBy: { date: "desc" },
    take: 200,
  });
}

export async function createExpense(input: {
  description: string;
  amount: number;
  category: string;
  date: Date;
  projectId?: string;
}) {
  const actor = await requireCurrentUser();
  if (!canManageFinance(actor.role)) return { success: false as const, error: "Недостаточно прав" };
  if (!input.description.trim() || input.amount <= 0) {
    return { success: false as const, error: "Заполните описание и сумму больше нуля" };
  }

  await prisma.expense.create({
    data: {
      description: input.description,
      amount: input.amount,
      category: input.category,
      date: input.date,
      projectId: input.projectId || null,
      createdById: actor.id,
    },
  });

  await logActivity(actor.id, "EXPENSE_ADD", `Расход «${input.description}» на ${input.amount}$`);
  revalidatePath("/finance");
  return { success: true as const };
}

export async function deleteExpense(id: string) {
  const actor = await requireCurrentUser();
  if (!canManageFinance(actor.role)) return { success: false as const, error: "Недостаточно прав" };
  await prisma.expense.delete({ where: { id } });
  revalidatePath("/finance");
  return { success: true as const };
}

export async function listPayouts() {
  const actor = await requireCurrentUser();
  if (!canViewFinance(actor.role)) return [];

  return prisma.payout.findMany({
    include: { user: { select: { name: true, avatarColor: true } }, createdBy: { select: { name: true } } },
    orderBy: { date: "desc" },
    take: 200,
  });
}

export async function createPayout(input: { userId: string; amount: number; note?: string; date: Date }) {
  const actor = await requireCurrentUser();
  if (!canManageFinance(actor.role)) return { success: false as const, error: "Недостаточно прав" };
  if (input.amount <= 0) return { success: false as const, error: "Сумма должна быть больше нуля" };

  const target = await prisma.user.findUnique({ where: { id: input.userId } });
  if (!target) return { success: false as const, error: "Сотрудник не найден" };

  await prisma.payout.create({
    data: {
      userId: input.userId,
      amount: input.amount,
      note: input.note || null,
      date: input.date,
      createdById: actor.id,
    },
  });

  await logActivity(actor.id, "PAYOUT_ADD", `Выплата ${input.amount}$ сотруднику ${target.name}`);
  revalidatePath("/finance");
  return { success: true as const };
}

export async function deletePayout(id: string) {
  const actor = await requireCurrentUser();
  if (!canManageFinance(actor.role)) return { success: false as const, error: "Недостаточно прав" };
  await prisma.payout.delete({ where: { id } });
  revalidatePath("/finance");
  return { success: true as const };
}

export async function listPayableEmployees() {
  await requireCurrentUser();
  return prisma.user.findMany({
    where: { isBlocked: false },
    select: { id: true, name: true, avatarColor: true },
    orderBy: { name: "asc" },
  });
}

/** Only used to scope expense creation's project dropdown to what the actor can see */
export async function listExpenseEligibleProjects() {
  const actor = await requireCurrentUser();
  return prisma.project.findMany({
    where: projectVisibilityWhere(actor.id, actor.role),
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
}
