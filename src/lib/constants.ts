import type { ProjectStatus } from "@/types";

export const STATUS_LABELS: Record<ProjectStatus, string> = {
  ACTIVE: "Работает",
  PAUSED: "Пауза",
  COMPLETED: "Завершен",
};

export const STATUS_BADGE_VARIANT: Record<ProjectStatus, "success" | "warning" | "secondary"> = {
  ACTIVE: "success",
  PAUSED: "warning",
  COMPLETED: "secondary",
};

export const PROJECT_COLORS = [
  "#4F7CFF",
  "#8B5CF6",
  "#34D399",
  "#FBBF24",
  "#F87171",
  "#F472B6",
  "#22D3EE",
  "#A3E635",
];

export const SORT_LABELS: Record<string, string> = {
  revenue: "По прибыли",
  name: "По названию",
  leads: "По количеству лидов",
  date: "По дате",
};
