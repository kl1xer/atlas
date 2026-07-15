"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { DollarSign, TrendingDown, TrendingUp, Calendar as CalendarIcon, Wallet, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  getFinanceSummary,
  listExpenses,
  createExpense,
  deleteExpense,
  listPayouts,
  createPayout,
  deletePayout,
  listPayableEmployees,
  listExpenseEligibleProjects,
} from "@/app/actions/finance";
import { formatCurrency, formatDate, getInitials, cn } from "@/lib/utils";
import { Header } from "@/components/dashboard/Header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Summary {
  allowed: boolean;
  totalRevenue?: number;
  totalExpenses?: number;
  totalPayouts?: number;
  totalCosts?: number;
  netProfit?: number;
  revenueToday?: number;
  revenueWeek?: number;
  revenueMonth?: number;
  projectRoi?: { id: string; name: string; color: string; revenue: number; spent: number; roi: number | null }[];
}

export function FinanceClient() {
  const [summary, setSummary] = useState<Summary | null>(null);

  async function refresh() {
    try {
      const data = await getFinanceSummary();
      setSummary(data as Summary);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    refresh();
  }, []);

  if (summary && !summary.allowed) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container py-16 text-center text-muted-foreground">
          У вас нет доступа к финансовой панели.
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container space-y-6 py-8">
        <div>
          <h1 className="font-display text-2xl font-semibold">Финансы</h1>
          <p className="text-sm text-muted-foreground">Доход, расходы, чистая прибыль и ROI по проектам</p>
        </div>

        {!summary ? (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StatCard icon={DollarSign} label="Общий доход" value={formatCurrency(summary.totalRevenue ?? 0)} accent />
              <StatCard icon={TrendingDown} label="Общие расходы" value={formatCurrency(summary.totalCosts ?? 0)} />
              <StatCard
                icon={TrendingUp}
                label="Чистая прибыль"
                value={formatCurrency(summary.netProfit ?? 0)}
                positive={(summary.netProfit ?? 0) >= 0}
              />
              <StatCard icon={Wallet} label="Выплаты сотрудникам" value={formatCurrency(summary.totalPayouts ?? 0)} />
              <StatCard icon={CalendarIcon} label="Доход за сегодня" value={formatCurrency(summary.revenueToday ?? 0)} />
              <StatCard icon={CalendarIcon} label="Доход за неделю" value={formatCurrency(summary.revenueWeek ?? 0)} />
              <StatCard icon={CalendarIcon} label="Доход за месяц" value={formatCurrency(summary.revenueMonth ?? 0)} />
              <StatCard icon={DollarSign} label="Расходы на рекламу и прочее" value={formatCurrency(summary.totalExpenses ?? 0)} />
            </div>

            <Card>
              <CardHeader>
                <CardTitle>ROI по проектам</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {summary.projectRoi && summary.projectRoi.length > 0 ? (
                  summary.projectRoi.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] px-4 py-3"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} />
                        <span className="truncate text-sm font-medium">{p.name}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-6 text-xs text-muted-foreground">
                        <span>Доход: {formatCurrency(p.revenue)}</span>
                        <span>Расход: {formatCurrency(p.spent)}</span>
                        <span
                          className={cn(
                            "font-mono font-semibold",
                            p.roi === null ? "text-muted-foreground" : p.roi >= 0 ? "text-emerald-400" : "text-red-400"
                          )}
                        >
                          {p.roi === null ? "Нет расходов" : `ROI: ${p.roi.toFixed(0)}%`}
                        </span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="py-6 text-center text-sm text-muted-foreground">Нет проектов</p>
                )}
              </CardContent>
            </Card>

            <Tabs defaultValue="expenses">
              <TabsList>
                <TabsTrigger value="expenses">Расходы</TabsTrigger>
                <TabsTrigger value="payouts">Выплаты сотрудникам</TabsTrigger>
              </TabsList>
              <TabsContent value="expenses">
                <ExpensesTab onChanged={refresh} />
              </TabsContent>
              <TabsContent value="payouts">
                <PayoutsTab onChanged={refresh} />
              </TabsContent>
            </Tabs>
          </>
        )}
      </main>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  accent,
  positive,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  accent?: boolean;
  positive?: boolean;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <Card className="p-4">
        <Icon className="h-4 w-4 text-muted-foreground" />
        <p
          className={cn(
            "mt-3 truncate font-mono text-xl font-semibold",
            accent && "text-gradient",
            positive === true && "text-emerald-400",
            positive === false && "text-red-400"
          )}
        >
          {value}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{label}</p>
      </Card>
    </motion.div>
  );
}

interface ExpenseRow {
  id: string;
  description: string;
  amount: number;
  category: string;
  date: string | Date;
  project: { name: string } | null;
  createdBy: { name: string };
}

const EXPENSE_CATEGORIES = [
  { value: "AD_SPEND", label: "Реклама" },
  { value: "SOFTWARE", label: "Софт/подписки" },
  { value: "SALARY", label: "Зарплата" },
  { value: "OTHER", label: "Прочее" },
];

function ExpensesTab({ onChanged }: { onChanged: () => void }) {
  const [expenses, setExpenses] = useState<ExpenseRow[] | null>(null);
  const [projects, setProjects] = useState<{ id: string; name: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("AD_SPEND");
  const [projectId, setProjectId] = useState<string>("none");

  async function refresh() {
    const [exp, proj] = await Promise.all([listExpenses(), listExpenseEligibleProjects()]);
    setExpenses(exp as unknown as ExpenseRow[]);
    setProjects(proj);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function handleCreate() {
    setSaving(true);
    const result = await createExpense({
      description,
      amount: Number(amount),
      category,
      date: new Date(),
      projectId: projectId === "none" ? undefined : projectId,
    });
    setSaving(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Расход добавлен");
    setOpen(false);
    setDescription("");
    setAmount("");
    refresh();
    onChanged();
  }

  async function handleDelete(id: string) {
    const result = await deleteExpense(id);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    refresh();
    onChanged();
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Расходы</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="gradient" size="sm">
              <Plus className="h-3.5 w-3.5" /> Добавить расход
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Новый расход</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Описание</Label>
                <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Facebook Ads бюджет" />
              </div>
              <div className="space-y-2">
                <Label>Сумма ($)</Label>
                <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Категория</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Проект (необязательно)</Label>
                <Select value={projectId} onValueChange={setProjectId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Без привязки</SelectItem>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Отмена
              </Button>
              <Button variant="gradient" onClick={handleCreate} disabled={saving || !description.trim() || !amount}>
                Добавить
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="space-y-2">
        {expenses === null ? (
          <Skeleton className="h-32 rounded-lg" />
        ) : expenses.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Пока нет расходов</p>
        ) : (
          expenses.map((e) => (
            <div key={e.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm">{e.description}</p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(e.date)} · {e.project?.name ?? "без проекта"} · {e.createdBy.name}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-mono text-sm text-red-400">-{formatCurrency(e.amount)}</span>
                <button onClick={() => handleDelete(e.id)} className="text-muted-foreground hover:text-red-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}

interface PayoutRow {
  id: string;
  amount: number;
  note: string | null;
  date: string | Date;
  user: { name: string; avatarColor: string };
  createdBy: { name: string };
}

function PayoutsTab({ onChanged }: { onChanged: () => void }) {
  const [payouts, setPayouts] = useState<PayoutRow[] | null>(null);
  const [employees, setEmployees] = useState<{ id: string; name: string; avatarColor: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [userId, setUserId] = useState("");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  async function refresh() {
    const [p, e] = await Promise.all([listPayouts(), listPayableEmployees()]);
    setPayouts(p as unknown as PayoutRow[]);
    setEmployees(e);
    if (e.length > 0 && !userId) setUserId(e[0].id);
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate() {
    if (!userId) return;
    setSaving(true);
    const result = await createPayout({ userId, amount: Number(amount), note: note || undefined, date: new Date() });
    setSaving(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Выплата добавлена");
    setOpen(false);
    setAmount("");
    setNote("");
    refresh();
    onChanged();
  }

  async function handleDelete(id: string) {
    const result = await deletePayout(id);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    refresh();
    onChanged();
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Выплаты сотрудникам</CardTitle>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button variant="gradient" size="sm">
              <Plus className="h-3.5 w-3.5" /> Новая выплата
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Новая выплата</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Сотрудник</Label>
                <Select value={userId} onValueChange={setUserId}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((e) => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Сумма ($)</Label>
                <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Заметка (необязательно)</Label>
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Зарплата за июль" />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Отмена
              </Button>
              <Button variant="gradient" onClick={handleCreate} disabled={saving || !amount || !userId}>
                Выплатить
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="space-y-2">
        {payouts === null ? (
          <Skeleton className="h-32 rounded-lg" />
        ) : payouts.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Пока нет выплат</p>
        ) : (
          payouts.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-white/[0.06] px-4 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback style={{ background: p.user.avatarColor }} className="text-[10px]">
                    {getInitials(p.user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm">{p.user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatDate(p.date)} {p.note ? `· ${p.note}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <span className="font-mono text-sm text-amber-400">-{formatCurrency(p.amount)}</span>
                <button onClick={() => handleDelete(p.id)} className="text-muted-foreground hover:text-red-400">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
