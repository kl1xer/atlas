import type { Project, LeadEntry, ProjectTag, ProjectFile } from "@prisma/client";

export type ProjectStatus = "ACTIVE" | "PAUSED" | "COMPLETED";

type ProjectWithTypedStatus = Omit<Project, "status"> & { status: ProjectStatus };

export type ProjectWithRelations = ProjectWithTypedStatus & {
  leadEntries: LeadEntry[];
  tags: ProjectTag[];
  files: ProjectFile[];
};

export type ProjectSummary = ProjectWithTypedStatus & {
  tags: ProjectTag[];
};

export type SortKey = "revenue" | "name" | "leads" | "date";
export type StatusFilter = "ALL" | ProjectStatus;

export interface DashboardStats {
  totalRevenue: number;
  totalProjects: number;
  totalLeads: number;
  avgLeadPrice: number;
  bestProject: { name: string; revenue: number } | null;
  lastUpdate: Date | null;
}
