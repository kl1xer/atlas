"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { canViewFinance } from "@/lib/permissions";
import { projectVisibilityWhere } from "@/lib/project-scope";

export interface CalendarItem {
  id: string;
  title: string;
  date: string | Date;
  type: "TASK_DEADLINE" | "MEETING" | "REMINDER" | "PAYOUT";
  meta?: string;
  color: string;
}

export async function getCalendarItems(monthStart: Date, monthEnd: Date) {
  const actor = await requireCurrentUser();

  const [tasks, events, payouts] = await Promise.all([
    prisma.task.findMany({
      where: {
        deadline: { gte: monthStart, lte: monthEnd },
        status: { not: "DONE" },
        project: projectVisibilityWhere(actor.id, actor.role),
      },
      select: { id: true, title: true, deadline: true, project: { select: { name: true, color: true } } },
    }),
    prisma.calendarEvent.findMany({
      where: { date: { gte: monthStart, lte: monthEnd } },
      select: { id: true, title: true, type: true, date: true, notes: true },
    }),
    canViewFinance(actor.role)
      ? prisma.payout.findMany({
          where: { date: { gte: monthStart, lte: monthEnd } },
          select: { id: true, amount: true, date: true, user: { select: { name: true } } },
        })
      : Promise.resolve([]),
  ]);

  const items: CalendarItem[] = [
    ...tasks
      .filter((t) => t.deadline)
      .map((t) => ({
        id: `task-${t.id}`,
        title: t.title,
        date: t.deadline as Date,
        type: "TASK_DEADLINE" as const,
        meta: t.project.name,
        color: t.project.color,
      })),
    ...events.map((e) => ({
      id: `event-${e.id}`,
      title: e.title,
      date: e.date,
      type: e.type as "MEETING" | "REMINDER",
      meta: e.notes ?? undefined,
      color: e.type === "MEETING" ? "#4F7CFF" : "#FBBF24",
    })),
    ...payouts.map((p) => ({
      id: `payout-${p.id}`,
      title: `Выплата: ${p.user.name}`,
      date: p.date,
      type: "PAYOUT" as const,
      meta: `${p.amount}$`,
      color: "#34D399",
    })),
  ];

  return items;
}

export async function createCalendarEvent(input: {
  title: string;
  type: "MEETING" | "REMINDER";
  date: Date;
  notes?: string;
}) {
  const actor = await requireCurrentUser();
  if (!input.title.trim()) return { success: false as const, error: "Введите название" };

  await prisma.calendarEvent.create({
    data: {
      title: input.title,
      type: input.type,
      date: input.date,
      notes: input.notes || null,
      createdById: actor.id,
    },
  });

  await logActivity(
    actor.id,
    "CALENDAR_EVENT_CREATE",
    `${input.type === "MEETING" ? "Встреча" : "Напоминание"}: ${input.title}`
  );
  revalidatePath("/calendar");
  return { success: true as const };
}

export async function deleteCalendarEvent(id: string) {
  await requireCurrentUser();
  await prisma.calendarEvent.delete({ where: { id } });
  revalidatePath("/calendar");
  return { success: true as const };
}
