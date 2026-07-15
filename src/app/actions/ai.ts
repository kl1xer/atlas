"use server";

import { prisma } from "@/lib/prisma";
import { requireCurrentUser } from "@/lib/auth";
import { canUseAiAssistant, ROLE_LABELS } from "@/lib/permissions";
import { STATUS_LABELS } from "@/lib/constants";
import type { ProjectStatus } from "@/types";

export type AiReportKind =
  | "PROJECT_ANALYSIS"
  | "FIND_ISSUES"
  | "SCALING_ADVICE"
  | "PROFIT_FORECAST"
  | "EMPLOYEE_PERFORMANCE"
  | "SHORT_REPORT"
  | "CUSTOM";

const KIND_PROMPTS: Record<AiReportKind, string> = {
  PROJECT_ANALYSIS:
    "Проанализируй текущие проекты агентства по их относительной доходности, динамике лидов и статусам (данные даны в виде рангов/категорий, без точных сумм). Выдели самые сильные и самые слабые проекты и объясни, почему.",
  FIND_ISSUES:
    "Найди проблемы и риски в данных агентства: застрявшие или слабые по рангу доходности проекты, просроченные задачи, перегруженных или недозагруженных сотрудников.",
  SCALING_ADVICE:
    "Дай рекомендации, какие проекты стоит масштабировать, а какие — поставить на паузу, основываясь на их относительном ранге доходности и динамике, без точных сумм.",
  PROFIT_FORECAST:
    "Опиши качественный прогноз динамики прибыли агентства на следующий месяц (рост / стабильность / спад) на основе относительной динамики дохода, расходов и выплат. Не называй точных сумм — только направление и уверенность прогноза.",
  EMPLOYEE_PERFORMANCE:
    "Проанализируй загрузку сотрудников на основе того, за сколькими проектами и какого ранга доходности они закреплены. Отметь, кто явно перегружен, а кто недозагружен.",
  SHORT_REPORT:
    "Составь краткий качественный управленческий отчёт по агентству: общее финансовое состояние (в категориях, без точных сумм), ключевые изменения, на что обратить внимание.",
  CUSTOM: "",
};

type Tier = "лидер" | "выше среднего" | "средний" | "ниже среднего" | "слабый";

/** Ranks a value among its peers into a qualitative tier — no raw numbers ever leave this function. */
function tierize(all: number[], value: number): Tier {
  if (all.length <= 1) return "средний";
  const sorted = [...all].sort((a, b) => a - b);
  const rank = sorted.indexOf(value) / (sorted.length - 1);
  if (rank >= 0.8) return "лидер";
  if (rank >= 0.6) return "выше среднего";
  if (rank >= 0.4) return "средний";
  if (rank >= 0.2) return "ниже среднего";
  return "слабый";
}

function marginBand(revenue: number, costs: number): string {
  if (revenue <= 0) return costs > 0 ? "нет дохода, только расходы" : "нет данных";
  const margin = (revenue - costs) / revenue;
  if (margin >= 0.4) return "высокая маржа (прибыльно)";
  if (margin >= 0.15) return "умеренная маржа (прибыльно)";
  if (margin >= 0) return "маржа близка к нулю";
  if (margin >= -0.2) return "небольшой убыток";
  return "значительный убыток";
}

/**
 * Builds a fully anonymized, non-monetary snapshot: relative tiers and qualitative
 * signals only. No dollar amounts, exact revenue/expense/payout figures, or prices
 * are ever included — this is what gets sent to the external Groq API.
 */
async function buildDataSnapshot() {
  const [projects, expenses, payouts, users, tasks, clients] = await Promise.all([
    prisma.project.findMany({
      select: {
        name: true,
        status: true,
        totalLeads: true,
        totalRevenue: true,
        startDate: true,
        members: { select: { user: { select: { name: true } } } },
      },
    }),
    prisma.expense.findMany({ select: { amount: true, category: true } }),
    prisma.payout.findMany({ select: { amount: true, userId: true } }),
    prisma.user.findMany({ select: { name: true, role: true, isBlocked: true } }),
    prisma.task.findMany({
      select: { title: true, status: true, deadline: true, project: { select: { name: true } } },
      where: { status: { not: "DONE" } },
      take: 50,
    }),
    prisma.client.findMany({ select: { company: true } }),
  ]);

  const totalRevenue = projects.reduce((s, p) => s + p.totalRevenue, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const totalPayouts = payouts.reduce((s, p) => s + p.amount, 0);
  const totalCosts = totalExpenses + totalPayouts;

  const revenues = projects.map((p) => p.totalRevenue);
  const leadCounts = projects.map((p) => p.totalLeads);

  const expenseByCategory = new Map<string, number>();
  for (const e of expenses) {
    expenseByCategory.set(e.category, (expenseByCategory.get(e.category) ?? 0) + e.amount);
  }
  const categoryRanking = Array.from(expenseByCategory.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([category]) => category);

  const payoutsByUser = new Map<string, number>();
  for (const p of payouts) {
    payoutsByUser.set(p.userId, (payoutsByUser.get(p.userId) ?? 0) + 1);
  }

  const lines: string[] = [];
  lines.push("=== СВОДКА АГЕНТСТВА (качественная, без точных сумм) ===");
  lines.push(`Всего проектов: ${projects.length}.`);
  lines.push(`Общее финансовое состояние: ${marginBand(totalRevenue, totalCosts)}.`);
  lines.push(`Расходы по категориям, от наибольшей к наименьшей доле: ${categoryRanking.join(", ") || "нет расходов"}.`);
  lines.push(`Выплат сотрудникам произведено: ${payouts.length} (получателей: ${payoutsByUser.size}).`);
  lines.push(`Сотрудников в команде: ${users.length} (заблокировано: ${users.filter((u) => u.isBlocked).length}).`);
  lines.push(`Клиентов: ${clients.length}.`);
  lines.push("");

  lines.push("=== ПРОЕКТЫ (ранги вместо точных цифр) ===");
  for (const p of projects) {
    const members = p.members.map((m) => m.user.name).join(", ") || "нет назначенных";
    const revenueTier = tierize(revenues, p.totalRevenue);
    const leadsTier = tierize(leadCounts, p.totalLeads);
    const ageDays = Math.max(0, Math.round((Date.now() - new Date(p.startDate).getTime()) / 86_400_000));
    lines.push(
      `- «${p.name}» (статус: ${STATUS_LABELS[p.status as ProjectStatus] ?? p.status}): доходность — ${revenueTier}, объём лидов — ${leadsTier}, длительность — ${ageDays} дн., команда: ${members}`
    );
  }
  lines.push("");

  lines.push("=== КОМАНДА ===");
  for (const u of users) {
    lines.push(
      `- ${u.name} — роль ${ROLE_LABELS[u.role as keyof typeof ROLE_LABELS] ?? u.role}${u.isBlocked ? " (заблокирован)" : ""}`
    );
  }
  lines.push("");

  lines.push("=== ОТКРЫТЫЕ ЗАДАЧИ (не выполнено) ===");
  if (tasks.length === 0) lines.push("Нет открытых задач.");
  for (const t of tasks) {
    lines.push(
      `- «${t.title}» (проект «${t.project.name}», статус ${t.status}${t.deadline ? `, дедлайн ${new Date(t.deadline).toISOString().slice(0, 10)}` : ""})`
    );
  }

  return lines.join("\n");
}

export async function runAiAnalysis(kind: AiReportKind, customQuestion?: string) {
  const actor = await requireCurrentUser();
  if (!canUseAiAssistant(actor.role)) {
    return { success: false as const, error: "Недостаточно прав для использования AI-ассистента" };
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return {
      success: false as const,
      error:
        "AI-ассистент не настроен: добавьте GROQ_API_KEY в файл .env (ключ можно получить на console.groq.com/keys) и перезапустите сервер.",
    };
  }

  const question = kind === "CUSTOM" ? customQuestion?.trim() : KIND_PROMPTS[kind];
  if (!question) {
    return { success: false as const, error: "Введите вопрос для AI-ассистента" };
  }

  const snapshot = await buildDataSnapshot();
  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: 1500,
        messages: [
          {
            role: "system",
            content:
              "Ты — операционный аналитик трафик-агентства Atlas Traffic. Тебе НЕ передают точные суммы дохода, расходов или прибыли — только относительные ранги (лидер/выше среднего/средний/ниже среднего/слабый), качественные категории и счётчики. Это осознанное ограничение конфиденциальности — не пытайся угадать или домыслить точные цифры в долларах, не выдумывай суммы. Отвечай по-русски, кратко и по делу, оперируй рангами и категориями из данных, структурируй ответ короткими абзацами или списками.",
          },
          {
            role: "user",
            content: `Данные агентства (без точных денежных сумм):\n\n${snapshot}\n\nЗадача: ${question}`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return { success: false as const, error: `Ошибка Groq API (${response.status}): ${errText.slice(0, 300)}` };
    }

    const data = await response.json();
    const text = (data.choices?.[0]?.message?.content ?? "").trim();

    return { success: true as const, text: text || "Модель не вернула текстовый ответ." };
  } catch (err) {
    return {
      success: false as const,
      error: `Не удалось связаться с Groq API: ${err instanceof Error ? err.message : "неизвестная ошибка"}`,
    };
  }
}
