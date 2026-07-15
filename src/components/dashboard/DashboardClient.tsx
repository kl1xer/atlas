"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { toast } from "sonner";
import type { ProjectWithRelations, SortKey, StatusFilter, DashboardStats } from "@/types";
import { canCreateProject, type Role } from "@/lib/permissions";
import { Header } from "@/components/dashboard/Header";
import { StatsCards } from "@/components/dashboard/StatsCards";
import { ChartsSection } from "@/components/dashboard/ChartsSection";
import { FiltersBar } from "@/components/dashboard/FiltersBar";
import { ProjectCard } from "@/components/dashboard/ProjectCard";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { CreateProjectDialog } from "@/components/dashboard/CreateProjectDialog";
import { exportProjectsToCsv, exportProjectsToExcel } from "@/lib/export";

export function DashboardClient({
  projects,
  currentRole,
}: {
  projects: ProjectWithRelations[];
  currentRole: Role;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [sort, setSort] = useState<SortKey>("revenue");
  const canCreate = canCreateProject(currentRole);

  const stats: DashboardStats = useMemo(() => {
    const totalRevenue = projects.reduce((sum, p) => sum + p.totalRevenue, 0);
    const totalLeads = projects.reduce((sum, p) => sum + p.totalLeads, 0);
    const avgLeadPrice = projects.length
      ? projects.reduce((sum, p) => sum + p.pricePerLead, 0) / projects.length
      : 0;
    const bestProject = projects.length
      ? projects.reduce((best, p) => (p.totalRevenue > (best?.totalRevenue ?? -1) ? p : best), projects[0])
      : null;
    const lastUpdate = projects.length
      ? new Date(Math.max(...projects.map((p) => new Date(p.updatedAt).getTime())))
      : null;

    return {
      totalRevenue,
      totalProjects: projects.length,
      totalLeads,
      avgLeadPrice,
      bestProject: bestProject ? { name: bestProject.name, revenue: bestProject.totalRevenue } : null,
      lastUpdate,
    };
  }, [projects]);

  const filtered = useMemo(() => {
    let result = projects;

    if (status !== "ALL") {
      result = result.filter((p) => p.status === status);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.client.toLowerCase().includes(q) ||
          p.tags.some((t) => t.label.toLowerCase().includes(q))
      );
    }

    const sorted = [...result].sort((a, b) => {
      switch (sort) {
        case "name":
          return a.name.localeCompare(b.name);
        case "leads":
          return b.totalLeads - a.totalLeads;
        case "date":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "revenue":
        default:
          return b.totalRevenue - a.totalRevenue;
      }
    });

    // Favorites always float to top
    return sorted.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite));
  }, [projects, status, search, sort]);

  // Hotkeys: "/" focuses search, "n" opens create dialog trigger via click
  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const target = e.target as HTMLElement;
      const isTyping = ["INPUT", "TEXTAREA"].includes(target.tagName);
      if (isTyping) return;

      if (e.key === "/") {
        e.preventDefault();
        document.getElementById("project-search-input")?.focus();
      }
      if (e.key.toLowerCase() === "n" && canCreate) {
        e.preventDefault();
        document.getElementById("create-project-trigger")?.click();
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [canCreate]);

  return (
    <div className="min-h-screen">
      <Header search={search} onSearchChange={setSearch} />

      <main className="container space-y-6 py-8">
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              {currentRole === "OWNER" || currentRole === "ADMIN"
                ? "Обзор всех проектов вашего агентства"
                : "Проекты, к которым у вас есть доступ"}
            </p>
          </div>
          {canCreate && <CreateProjectDialog />}
        </div>

        <StatsCards stats={stats} />

        <ChartsSection projects={projects} />

        <FiltersBar
          status={status}
          onStatusChange={setStatus}
          sort={sort}
          onSortChange={setSort}
          onExportCsv={() => {
            exportProjectsToCsv(filtered);
            toast.success("CSV файл скачан");
          }}
          onExportExcel={() => {
            exportProjectsToExcel(filtered);
            toast.success("Excel файл скачан");
          }}
        />

        {filtered.length === 0 ? (
          <EmptyState filtered={projects.length > 0} canCreate={canCreate} />
        ) : (
          <motion.div layout className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <AnimatePresence mode="popLayout">
              {filtered.map((project, index) => (
                <ProjectCard key={project.id} project={project} index={index} currentRole={currentRole} />
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </main>
    </div>
  );
}
