"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { getClientDetail, addClientPayment, deleteClientPayment } from "@/app/actions/clients";
import { formatCurrency, formatDate } from "@/lib/utils";
import { STATUS_LABELS, STATUS_BADGE_VARIANT } from "@/lib/constants";
import type { ProjectStatus } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import Link from "next/link";

interface ClientDetail {
  id: string;
  company: string;
  contactName: string | null;
  telegram: string | null;
  discord: string | null;
  email: string | null;
  country: string | null;
  currency: string;
  notes: string | null;
  totalRevenue: number;
  totalPaid: number;
  debt: number;
  projects: { id: string; name: string; status: string; totalRevenue: number; totalLeads: number; color: string }[];
  payments: { id: string; amount: number; note: string | null; paidAt: string | Date }[];
}

export function ClientDetailDialog({
  clientId,
  open,
  onOpenChange,
  onChanged,
}: {
  clientId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
}) {
  const [detail, setDetail] = useState<ClientDetail | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  async function refresh() {
    if (!clientId) return;
    const data = await getClientDetail(clientId);
    setDetail(data as unknown as ClientDetail | null);
  }

  useEffect(() => {
    if (open && clientId) refresh();
    if (!open) setDetail(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, clientId]);

  async function handleAddPayment() {
    if (!clientId || !amount) return;
    setSaving(true);
    const result = await addClientPayment(clientId, Number(amount), note || undefined);
    setSaving(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Платёж добавлен");
    setAmount("");
    setNote("");
    refresh();
    onChanged();
  }

  async function handleDeletePayment(id: string) {
    const result = await deleteClientPayment(id);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    refresh();
    onChanged();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {!detail ? (
          <div className="space-y-3 py-4">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-24 rounded-lg" />
          </div>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{detail.company}</DialogTitle>
              <DialogDescription>
                {[detail.contactName, detail.email, detail.telegram, detail.discord, detail.country]
                  .filter(Boolean)
                  .join(" · ") || "Контакты не указаны"}
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="text-xs text-muted-foreground">Доход от клиента</p>
                <p className="font-mono text-lg font-semibold">{formatCurrency(detail.totalRevenue)}</p>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="text-xs text-muted-foreground">Оплачено</p>
                <p className="font-mono text-lg font-semibold text-emerald-400">{formatCurrency(detail.totalPaid)}</p>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                <p className="text-xs text-muted-foreground">Задолженность</p>
                <p className={`font-mono text-lg font-semibold ${detail.debt > 0 ? "text-red-400" : "text-emerald-400"}`}>
                  {formatCurrency(detail.debt)}
                </p>
              </div>
            </div>

            {detail.notes && <p className="rounded-lg bg-white/[0.02] p-3 text-sm text-muted-foreground">{detail.notes}</p>}

            <div className="space-y-2">
              <Label>Проекты клиента ({detail.projects.length})</Label>
              {detail.projects.length === 0 ? (
                <p className="text-sm text-muted-foreground">Нет привязанных проектов</p>
              ) : (
                <div className="space-y-1.5">
                  {detail.projects.map((p) => (
                    <Link
                      key={p.id}
                      href={`/projects/${p.id}`}
                      className="flex items-center justify-between rounded-lg border border-white/[0.06] px-3 py-2 text-sm hover:bg-white/[0.03]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
                        {p.name}
                        <Badge variant={STATUS_BADGE_VARIANT[p.status as ProjectStatus]}>
                          {STATUS_LABELS[p.status as ProjectStatus]}
                        </Badge>
                      </div>
                      <span className="flex items-center gap-1 text-muted-foreground">
                        {formatCurrency(p.totalRevenue)} <ExternalLink className="h-3 w-3" />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <Separator />

            <div className="space-y-2">
              <Label>История платежей</Label>
              <div className="max-h-40 space-y-1.5 overflow-y-auto no-scrollbar">
                {detail.payments.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Платежей ещё не было</p>
                ) : (
                  detail.payments.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-lg bg-white/[0.02] px-3 py-2 text-sm">
                      <div>
                        <span className="font-mono text-emerald-400">{formatCurrency(p.amount)}</span>
                        <span className="ml-2 text-xs text-muted-foreground">
                          {formatDate(p.paidAt)} {p.note ? `· ${p.note}` : ""}
                        </span>
                      </div>
                      <button onClick={() => handleDeletePayment(p.id)} className="text-muted-foreground hover:text-red-400">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
              <div className="flex gap-2 pt-1">
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Сумма"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-32"
                />
                <Input placeholder="Заметка (необязательно)" value={note} onChange={(e) => setNote(e.target.value)} />
                <Button variant="gradient" onClick={handleAddPayment} disabled={saving || !amount}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
