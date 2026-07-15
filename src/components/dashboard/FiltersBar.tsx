"use client";

import { ArrowUpDown, Download, FileSpreadsheet } from "lucide-react";
import type { SortKey, StatusFilter } from "@/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Все проекты" },
  { value: "ACTIVE", label: "Работают" },
  { value: "PAUSED", label: "Пауза" },
  { value: "COMPLETED", label: "Завершены" },
];

export function FiltersBar({
  status,
  onStatusChange,
  sort,
  onSortChange,
  onExportCsv,
  onExportExcel,
}: {
  status: StatusFilter;
  onStatusChange: (status: StatusFilter) => void;
  sort: SortKey;
  onSortChange: (sort: SortKey) => void;
  onExportCsv: () => void;
  onExportExcel: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap gap-1 rounded-lg border border-white/[0.06] bg-white/[0.02] p-1">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onStatusChange(tab.value)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              status === tab.value
                ? "bg-primary text-primary-foreground shadow"
                : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Select value={sort} onValueChange={(v) => onSortChange(v as SortKey)}>
          <SelectTrigger className="w-[190px]">
            <ArrowUpDown className="h-3.5 w-3.5 mr-1.5 opacity-60" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="revenue">По прибыли</SelectItem>
            <SelectItem value="name">По названию</SelectItem>
            <SelectItem value="leads">По количеству лидов</SelectItem>
            <SelectItem value="date">По дате</SelectItem>
          </SelectContent>
        </Select>

        <Button variant="outline" size="icon" onClick={onExportCsv} title="Экспорт в CSV" aria-label="Экспорт в CSV">
          <Download className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="icon" onClick={onExportExcel} title="Экспорт в Excel" aria-label="Экспорт в Excel">
          <FileSpreadsheet className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
