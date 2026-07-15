"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search, Building2, Pencil, Trash2, MoreVertical } from "lucide-react";
import { toast } from "sonner";
import { listClients, deleteClient } from "@/app/actions/clients";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { canManageClients, type Role } from "@/lib/permissions";
import { Header } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { ClientFormDialog } from "@/components/clients/ClientFormDialog";
import { ClientDetailDialog } from "@/components/clients/ClientDetailDialog";

interface ClientRow {
  id: string;
  company: string;
  contactName: string | null;
  telegram: string | null;
  discord: string | null;
  email: string | null;
  country: string | null;
  currency: string;
  notes: string | null;
  createdAt: string | Date;
  projectCount: number;
  totalRevenue: number;
  totalPaid: number;
  debt: number;
}

export function ClientsClient({ currentRole }: { currentRole: Role }) {
  const [clients, setClients] = useState<ClientRow[] | null>(null);
  const [search, setSearch] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editingClient, setEditingClient] = useState<ClientRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ClientRow | null>(null);
  const canManage = canManageClients(currentRole);

  async function refresh() {
    try {
      const data = await listClients();
      setClients(data as unknown as ClientRow[]);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  const filtered = useMemo(() => {
    if (!clients) return [];
    if (!search.trim()) return clients;
    const q = search.toLowerCase();
    return clients.filter((c) => c.company.toLowerCase().includes(q) || (c.contactName ?? "").toLowerCase().includes(q));
  }, [clients, search]);

  async function handleDelete() {
    if (!deleteTarget) return;
    const result = await deleteClient(deleteTarget.id);
    setDeleteTarget(null);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Клиент удалён");
    refresh();
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container space-y-6 py-8">
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold">Клиенты</h1>
            <p className="text-sm text-muted-foreground">Компании, контакты и задолженности</p>
          </div>
          {canManage && <ClientFormDialog onSaved={refresh} />}
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск клиентов..." className="pl-9" />
        </div>

        {clients === null ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-20 text-center text-muted-foreground">
            <Building2 className="h-8 w-8" />
            <p className="text-sm">{clients.length === 0 ? "Пока нет клиентов" : "Ничего не найдено"}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((c, i) => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className="cursor-pointer p-5 transition-colors hover:bg-white/[0.04]" onClick={() => setDetailId(c.id)}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-base font-semibold">{c.company}</h3>
                      <p className="truncate text-xs text-muted-foreground">{c.contactName ?? "Контакт не указан"}</p>
                    </div>
                    {canManage && (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button
                            onClick={(e) => e.stopPropagation()}
                            className="rounded-md p-1 text-muted-foreground hover:bg-white/[0.06]"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              setEditingClient(c);
                            }}
                          >
                            <Pencil className="h-4 w-4 mr-2" /> Редактировать
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeleteTarget(c);
                            }}
                            className="text-red-400 focus:text-red-400"
                          >
                            <Trash2 className="h-4 w-4 mr-2" /> Удалить
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <Badge variant="outline">{c.projectCount} проектов</Badge>
                    <Badge variant="outline">{c.currency}</Badge>
                    {c.country && <Badge variant="outline">{c.country}</Badge>}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-white/[0.03] p-2">
                      <p className="text-muted-foreground">Доход</p>
                      <p className="font-mono text-sm font-semibold">{formatCurrency(c.totalRevenue)}</p>
                    </div>
                    <div className="rounded-lg bg-white/[0.03] p-2">
                      <p className="text-muted-foreground">Долг</p>
                      <p className={cn("font-mono text-sm font-semibold", c.debt > 0 ? "text-red-400" : "text-emerald-400")}>
                        {formatCurrency(c.debt)}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] text-muted-foreground">Добавлен {formatDate(c.createdAt)}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <ClientDetailDialog clientId={detailId} open={!!detailId} onOpenChange={(o) => !o && setDetailId(null)} onChanged={refresh} />

      <ClientFormDialog
        open={!!editingClient}
        onOpenChange={(o) => !o && setEditingClient(null)}
        onSaved={() => {
          refresh();
          setEditingClient(null);
        }}
        editing={editingClient ?? undefined}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить «{deleteTarget?.company}»?</AlertDialogTitle>
            <AlertDialogDescription>
              Клиент будет удалён, а его проекты останутся в системе без привязки к клиенту.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Удалить</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
