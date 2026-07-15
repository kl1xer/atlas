"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, Pencil, Trash2, Star, DollarSign, Users, TrendingUp, Calendar } from "lucide-react";
import { toast } from "sonner";
import type { ProjectWithRelations } from "@/types";
import { formatCurrency, formatDate, formatNumber, getInitials, cn } from "@/lib/utils";
import { STATUS_LABELS, STATUS_BADGE_VARIANT } from "@/lib/constants";
import { canEditProjectDetails, canDeleteProject, canAssignMembers, type Role } from "@/lib/permissions";
import { toggleFavorite } from "@/app/actions/projects";
import { Header } from "@/components/dashboard/Header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { EditProjectDialog } from "@/components/dashboard/EditProjectDialog";
import { DeleteProjectDialog } from "@/components/dashboard/DeleteProjectDialog";
import { AddLeadsDialog } from "@/components/project/AddLeadsDialog";
import { HistoryTable } from "@/components/project/HistoryTable";
import { FilesSection } from "@/components/project/FilesSection";
import { TasksSection } from "@/components/project/TasksSection";
import { AssignMembersDialog } from "@/components/project/AssignMembersDialog";

interface ProjectMemberUser {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

export function ProjectDetailClient({
  project,
  currentRole,
}: {
  project: ProjectWithRelations & { members: { user: ProjectMemberUser }[] };
  currentRole: Role;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const canEdit = canEditProjectDetails(currentRole);
  const canDelete = canDeleteProject(currentRole);
  const canAssign = canAssignMembers(currentRole);

  async function handleFavorite() {
    const result = await toggleFavorite(project.id);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(project.isFavorite ? "Убрано из избранного" : "Добавлено в избранное");
  }

  const sortedEntries = [...project.leadEntries].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container space-y-6 py-8">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Назад к дашборду
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-6"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <span className="mt-2 h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl font-semibold">{project.name}</h1>
                  <Badge variant={STATUS_BADGE_VARIANT[project.status]}>{STATUS_LABELS[project.status]}</Badge>
                </div>
                <p className="mt-1 text-muted-foreground">{project.client}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <Badge key={tag.id} variant="outline">
                      {tag.label}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={handleFavorite} aria-label="Избранное">
                <Star className={cn("h-4 w-4", project.isFavorite ? "fill-amber-400 text-amber-400" : "")} />
              </Button>
              {canEdit && (
                <Button variant="outline" size="icon" onClick={() => setEditOpen(true)} aria-label="Редактировать">
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {canDelete && (
                <Button variant="outline" size="icon" onClick={() => setDeleteOpen(true)} aria-label="Удалить">
                  <Trash2 className="h-4 w-4 text-red-400" />
                </Button>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatBox icon={DollarSign} label="Цена за лид" value={formatCurrency(project.pricePerLead)} />
            <StatBox icon={Users} label="Всего лидов" value={formatNumber(project.totalLeads)} />
            <StatBox icon={TrendingUp} label="Общий доход" value={formatCurrency(project.totalRevenue)} accent />
            <StatBox icon={Calendar} label="Дата начала" value={formatDate(project.startDate)} />
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <AddLeadsDialog projectId={project.id} pricePerLead={project.pricePerLead} />
            {canAssign && (
              <AssignMembersDialog
                projectId={project.id}
                currentMemberIds={project.members.map((m) => m.user.id)}
              />
            )}
          </div>
        </motion.div>

        {project.members.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                Назначенные сотрудники
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              {project.members.map(({ user }) => (
                <div
                  key={user.id}
                  className="flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.02] py-1 pl-1 pr-3"
                >
                  <Avatar className="h-6 w-6">
                    <AvatarFallback style={{ background: user.avatarColor }} className="text-[10px]">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-xs">{user.name}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {project.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Заметки</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">{project.notes}</p>
            </CardContent>
          </Card>
        )}

        <TasksSection projectId={project.id} />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <HistoryTable entries={sortedEntries} projectName={project.name} />
          </div>
          <FilesSection projectId={project.id} files={project.files} />
        </div>
      </main>

      {canEdit && <EditProjectDialog project={project} open={editOpen} onOpenChange={setEditOpen} />}
      {canDelete && (
        <DeleteProjectDialog projectId={project.id} projectName={project.name} open={deleteOpen} onOpenChange={setDeleteOpen} />
      )}
    </div>
  );
}

function StatBox({
  icon: Icon,
  label,
  value,
  accent,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="h-3.5 w-3.5" /> {label}
      </div>
      <p className={cn("mt-1.5 font-mono text-xl font-semibold", accent && "text-gradient")}>{value}</p>
    </div>
  );
}
