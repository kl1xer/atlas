import * as XLSX from "xlsx";
import type { ProjectSummary } from "@/types";
import { STATUS_LABELS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

function projectsToRows(projects: ProjectSummary[]) {
  return projects.map((p) => ({
    Проект: p.name,
    Клиент: p.client,
    "Цена за лид ($)": p.pricePerLead,
    Статус: STATUS_LABELS[p.status],
    Лидов: p.totalLeads,
    "Доход ($)": p.totalRevenue,
    "Дата создания": formatDate(p.createdAt),
  }));
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportProjectsToCsv(projects: ProjectSummary[]) {
  const rows = projectsToRows(projects);
  if (rows.length === 0) return;

  const headers = Object.keys(rows[0]);
  const csvLines = [
    headers.join(","),
    ...rows.map((row) =>
      headers.map((h) => `"${String((row as Record<string, unknown>)[h]).replace(/"/g, '""')}"`).join(",")
    ),
  ];

  const blob = new Blob(["\uFEFF" + csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `atlas-traffic-projects-${Date.now()}.csv`);
}

export function exportProjectsToExcel(projects: ProjectSummary[]) {
  const rows = projectsToRows(projects);
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Проекты");
  XLSX.writeFile(workbook, `atlas-traffic-projects-${Date.now()}.xlsx`);
}

export function exportHistoryToCsv(
  entries: { createdAt: Date | string; projectName: string; quantity: number; revenue: number }[]
) {
  if (entries.length === 0) return;
  const headers = ["Дата", "Проект", "Добавлено лидов", "Прибыль ($)"];
  const csvLines = [
    headers.join(","),
    ...entries.map((e) =>
      [`"${formatDate(e.createdAt)}"`, `"${e.projectName}"`, e.quantity, e.revenue].join(",")
    ),
  ];
  const blob = new Blob(["\uFEFF" + csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
  downloadBlob(blob, `atlas-traffic-history-${Date.now()}.csv`);
}
