"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search, MoreVertical, ShieldCheck, Ban, ShieldOff, Trash2, Link2, X } from "lucide-react";
import { toast } from "sonner";
import {
  listEmployees,
  listInvites,
  revokeInvite,
  updateUserRole,
  setUserBlocked,
  deleteUser,
} from "@/app/actions/employees";
import {
  ROLE_LABELS,
  ASSIGNABLE_ROLES,
  canActOnUser,
  type Role,
} from "@/lib/permissions";
import { formatDate, formatLastSeen, getInitials, cn } from "@/lib/utils";
import { Header } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { InviteEmployeeDialog } from "@/components/employees/InviteEmployeeDialog";

interface EmployeeRow {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  avatarColor: string;
  role: Role;
  isBlocked: boolean;
  createdAt: string | Date;
  lastSeenAt: string | Date;
  isOnline: boolean;
  projectCount: number;
  isSelf: boolean;
}

interface InviteRow {
  id: string;
  email: string;
  role: string;
  createdAt: string | Date;
}

type SortKey = "name" | "role" | "date" | "projects";

export function EmployeesClient({ currentRole }: { currentRole: Role }) {
  const [employees, setEmployees] = useState<EmployeeRow[] | null>(null);
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"ALL" | Role>("ALL");
  const [sort, setSort] = useState<SortKey>("date");
  const [deleteTarget, setDeleteTarget] = useState<EmployeeRow | null>(null);

  async function refresh() {
    try {
      const [emps, inv] = await Promise.all([listEmployees(), listInvites()]);
      setEmployees(emps as EmployeeRow[]);
      setInvites(inv as InviteRow[]);
    } catch {
      // ignore transient errors (e.g. session just expired) — page-level guard handles redirect
    }
  }

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 15_000);
    return () => clearInterval(interval);
  }, []);

  const filtered = useMemo(() => {
    if (!employees) return [];
    let result = employees;

    if (roleFilter !== "ALL") result = result.filter((e) => e.role === roleFilter);

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((e) => e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q));
    }

    return [...result].sort((a, b) => {
      switch (sort) {
        case "name":
          return a.name.localeCompare(b.name);
        case "role":
          return a.role.localeCompare(b.role);
        case "projects":
          return b.projectCount - a.projectCount;
        case "date":
        default:
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
    });
  }, [employees, roleFilter, search, sort]);

  async function handleRoleChange(userId: string, role: Role) {
    const result = await updateUserRole(userId, role);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Роль обновлена");
    refresh();
  }

  async function handleBlockToggle(row: EmployeeRow) {
    const result = await setUserBlocked(row.id, !row.isBlocked);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(row.isBlocked ? "Пользователь разблокирован" : "Пользователь заблокирован");
    refresh();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const result = await deleteUser(deleteTarget.id);
    setDeleteTarget(null);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Пользователь удалён");
    refresh();
  }

  async function handleRevokeInvite(id: string) {
    const result = await revokeInvite(id);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Приглашение отозвано");
    refresh();
  }

  const canInviteAdmin = currentRole === "OWNER";

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container space-y-6 py-8">
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold">Сотрудники</h1>
            <p className="text-sm text-muted-foreground">Управление командой, ролями и доступом</p>
          </div>
          <InviteEmployeeDialog canInviteAdmin={canInviteAdmin} />
        </div>

        {invites.length > 0 && (
          <Card className="p-4">
            <p className="mb-3 flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Link2 className="h-3.5 w-3.5" /> Ожидают регистрации ({invites.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {invites.map((inv) => (
                <span
                  key={inv.id}
                  className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.02] py-1 pl-3 pr-1.5 text-xs"
                >
                  {inv.email} · {ROLE_LABELS[inv.role as Role] ?? inv.role}
                  <button
                    onClick={() => handleRevokeInvite(inv.id)}
                    className="rounded-full p-1 text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
                    aria-label="Отозвать приглашение"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </Card>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск сотрудников..." className="pl-9" />
          </div>
          <div className="flex gap-2">
            <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as "ALL" | Role)}>
              <SelectTrigger className="w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Все роли</SelectItem>
                <SelectItem value="OWNER">Владелец</SelectItem>
                <SelectItem value="ADMIN">Администратор</SelectItem>
                <SelectItem value="MANAGER">Менеджер</SelectItem>
                <SelectItem value="EMPLOYEE">Сотрудник</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={(v) => setSort(v as SortKey)}>
              <SelectTrigger className="w-[170px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">По дате регистрации</SelectItem>
                <SelectItem value="name">По имени</SelectItem>
                <SelectItem value="role">По роли</SelectItem>
                <SelectItem value="projects">По количеству проектов</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Card className="overflow-hidden">
          {employees === null ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <p className="p-10 text-center text-sm text-muted-foreground">Никого не найдено</p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {filtered.map((row, i) => {
                const canAct = canActOnUser(currentRole, row.role) && !row.isSelf;
                return (
                  <motion.div
                    key={row.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: Math.min(i, 10) * 0.02 }}
                    className="flex flex-col gap-3 p-4 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative shrink-0">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback style={{ background: row.avatarColor }}>{getInitials(row.name)}</AvatarFallback>
                        </Avatar>
                        <span
                          className={cn(
                            "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background",
                            row.isOnline ? "bg-emerald-400" : "bg-zinc-600"
                          )}
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium">{row.name}</p>
                          {row.isBlocked && <Badge variant="destructive">Заблокирован</Badge>}
                          {row.isSelf && <span className="text-xs text-muted-foreground">(вы)</span>}
                        </div>
                        <p className="truncate text-xs text-muted-foreground">{row.email}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 sm:gap-6">
                      <div className="text-xs text-muted-foreground">
                        <p className="text-foreground">{row.projectCount}</p>
                        проектов
                      </div>
                      <div className="text-xs text-muted-foreground">
                        <p className="text-foreground">{formatDate(row.createdAt)}</p>
                        регистрация
                      </div>
                      <div className="min-w-[150px] text-xs text-muted-foreground">
                        {row.isOnline ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-400">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> В сети
                          </span>
                        ) : (
                          formatLastSeen(row.lastSeenAt)
                        )}
                      </div>

                      {canActOnUser(currentRole, row.role) ? (
                        <Select value={row.role} onValueChange={(v) => handleRoleChange(row.id, v as Role)} disabled={row.isSelf}>
                          <SelectTrigger className="h-8 w-[150px] text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ASSIGNABLE_ROLES.filter((r) => currentRole === "OWNER" || r !== "ADMIN" || row.role === "ADMIN").map(
                              (r) => (
                                <SelectItem key={r} value={r}>
                                  {ROLE_LABELS[r]}
                                </SelectItem>
                              )
                            )}
                          </SelectContent>
                        </Select>
                      ) : (
                        <Badge variant="outline">{ROLE_LABELS[row.role]}</Badge>
                      )}

                      {canAct && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Действия</DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleBlockToggle(row)}>
                              {row.isBlocked ? (
                                <>
                                  <ShieldCheck className="h-4 w-4 mr-2" /> Разблокировать
                                </>
                              ) : (
                                <>
                                  <ShieldOff className="h-4 w-4 mr-2" /> Заблокировать
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setDeleteTarget(row)}
                              className="text-red-400 focus:text-red-400"
                            >
                              <Trash2 className="h-4 w-4 mr-2" /> Удалить
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </Card>
      </main>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить {deleteTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Пользователь и его сообщения в чате будут удалены безвозвратно. Проекты, которые он создал, останутся в
              системе.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              <Ban className="h-4 w-4" /> Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
