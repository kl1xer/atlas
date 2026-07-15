"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Star, MoreVertical, Pencil, Trash2, ArrowUpRight, Users, DollarSign } from "lucide-react";
import { toast } from "sonner";
import type { ProjectSummary } from "@/types";
import { formatCurrency, formatDate, formatNumber, cn } from "@/lib/utils";
import { STATUS_LABELS, STATUS_BADGE_VARIANT } from "@/lib/constants";
import { canEditProjectDetails, canDeleteProject, type Role } from "@/lib/permissions";
import { toggleFavorite } from "@/app/actions/projects";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { EditProjectDialog } from "@/components/dashboard/EditProjectDialog";
import { DeleteProjectDialog } from "@/components/dashboard/DeleteProjectDialog";

export function ProjectCard({
  project,
  index,
  currentRole,
}: {
  project: ProjectSummary;
  index: number;
  currentRole: Role;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [favoritePending, setFavoritePending] = useState(false);

  const canEdit = canEditProjectDetails(currentRole);
  const canDelete = canDeleteProject(currentRole);
  const hasMenu = canEdit || canDelete;

  async function handleFavorite() {
    setFavoritePending(true);
    const result = await toggleFavorite(project.id);
    setFavoritePending(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(project.isFavorite ? "Убрано из избранного" : "Добавлено в избранное");
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.3, delay: Math.min(index, 8) * 0.03 }}
    >
      <Card className="group relative overflow-hidden glass-hover transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/40">
        <div
          className="absolute inset-x-0 top-0 h-1 opacity-80"
          style={{ background: `linear-gradient(90deg, ${project.color}, transparent)` }}
        />

        <div className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
                <h3 className="truncate font-display text-base font-semibold">{project.name}</h3>
              </div>
              <p className="mt-1 truncate text-sm text-muted-foreground">{project.client}</p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={handleFavorite}
                disabled={favoritePending}
                aria-label="Избранное"
              >
                <Star
                  className={cn(
                    "h-4 w-4 transition-colors",
                    project.isFavorite ? "fill-amber-400 text-amber-400" : "text-muted-foreground"
                  )}
                />
              </Button>
              {hasMenu && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {canEdit && (
                      <DropdownMenuItem onClick={() => setEditOpen(true)}>
                        <Pencil className="h-4 w-4 mr-2" /> Редактировать
                      </DropdownMenuItem>
                    )}
                    {canDelete && (
                      <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="text-red-400 focus:text-red-400">
                        <Trash2 className="h-4 w-4 mr-2" /> Удалить
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>

          <div className="mt-4 flex items-center gap-2">
            <Badge variant={STATUS_BADGE_VARIANT[project.status]}>{STATUS_LABELS[project.status]}</Badge>
            {project.tags.slice(0, 2).map((tag) => (
              <Badge key={tag.id} variant="outline">
                {tag.label}
              </Badge>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-white/[0.03] p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5" /> Лидов
              </div>
              <p className="mt-1 font-mono text-lg font-semibold">{formatNumber(project.totalLeads)}</p>
            </div>
            <div className="rounded-lg bg-white/[0.03] p-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <DollarSign className="h-3.5 w-3.5" /> Доход
              </div>
              <p className="mt-1 font-mono text-lg font-semibold text-gradient">{formatCurrency(project.totalRevenue)}</p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
            <span>Цена лида: {formatCurrency(project.pricePerLead)}</span>
            <span>{formatDate(project.createdAt)}</span>
          </div>

          <Button asChild variant="outline" className="mt-4 w-full group/btn">
            <Link href={`/projects/${project.id}`}>
              Открыть
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5" />
            </Link>
          </Button>
        </div>
      </Card>

      {canEdit && <EditProjectDialog project={project} open={editOpen} onOpenChange={setEditOpen} />}
      {canDelete && (
        <DeleteProjectDialog
          projectId={project.id}
          projectName={project.name}
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
        />
      )}
    </motion.div>
  );
}
