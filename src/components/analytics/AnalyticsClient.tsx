"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from "recharts";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
} from "date-fns";
import { ru } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ProjectWithRelations } from "@/types";
import { STATUS_LABELS } from "@/lib/constants";
import { formatCurrency, formatNumber, cn } from "@/lib/utils";
import { Header } from "@/components/dashboard/Header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "#34D399",
  PAUSED: "#FBBF24",
  COMPLETED: "#8B8FA3",
};

export function AnalyticsClient({ projects }: { projects: ProjectWithRelations[] }) {
  const [month, setMonth] = useState(new Date());

  const revenueByStatus = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of projects) {
      map.set(p.status, (map.get(p.status) ?? 0) + p.totalRevenue);
    }
    return Array.from(map.entries()).map(([status, revenue]) => ({
      name: STATUS_LABELS[status as keyof typeof STATUS_LABELS],
      value: revenue,
      status,
    }));
  }, [projects]);

  const topProjects = useMemo(
    () =>
      [...projects]
        .sort((a, b) => b.totalRevenue - a.totalRevenue)
        .slice(0, 6)
        .map((p) => ({ name: p.name, revenue: p.totalRevenue, leads: p.totalLeads })),
    [projects]
  );

  const allEntries = useMemo(
    () => projects.flatMap((p) => p.leadEntries.map((e) => ({ ...e, projectName: p.name }))),
    [projects]
  );

  const monthlyTrend = useMemo(() => {
    const sorted = [...allEntries].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    );
    const byMonth = new Map<string, { month: string; revenue: number }>();
    for (const e of sorted) {
      const key = format(new Date(e.createdAt), "MMM yyyy", { locale: ru });
      const existing = byMonth.get(key);
      if (existing) existing.revenue += e.revenue;
      else byMonth.set(key, { month: key, revenue: e.revenue });
    }
    return Array.from(byMonth.values());
  }, [allEntries]);

  const daysInMonth = useMemo(() => {
    const start = startOfMonth(month);
    const end = endOfMonth(month);
    return eachDayOfInterval({ start, end });
  }, [month]);

  const leadsPerDay = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of allEntries) {
      const key = format(new Date(e.createdAt), "yyyy-MM-dd");
      map.set(key, (map.get(key) ?? 0) + e.quantity);
    }
    return map;
  }, [allEntries]);

  const maxLeadsInDay = Math.max(1, ...Array.from(leadsPerDay.values()));

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container space-y-6 py-8">
        <div>
          <h1 className="font-display text-2xl font-semibold">Аналитика</h1>
          <p className="text-sm text-muted-foreground">Подробная статистика и активность по всем проектам</p>
        </div>

        <Tabs defaultValue="overview">
          <TabsList>
            <TabsTrigger value="overview">Обзор</TabsTrigger>
            <TabsTrigger value="calendar">Календарь</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid gap-4 lg:grid-cols-3">
              <Card className="lg:col-span-2 p-2">
                <CardHeader>
                  <CardTitle>Доход по месяцам</CardTitle>
                </CardHeader>
                <CardContent>
                  {monthlyTrend.length > 0 ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <LineChart data={monthlyTrend}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                        <XAxis dataKey="month" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
                        <Tooltip
                          contentStyle={{ background: "rgba(12,13,19,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 }}
                          formatter={(value: number) => [formatCurrency(value), "Доход"]}
                        />
                        <Line type="monotone" dataKey="revenue" stroke="#4F7CFF" strokeWidth={2.5} dot={{ r: 3 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyChart />
                  )}
                </CardContent>
              </Card>

              <Card className="p-2">
                <CardHeader>
                  <CardTitle>Доход по статусу</CardTitle>
                </CardHeader>
                <CardContent>
                  {revenueByStatus.some((s) => s.value > 0) ? (
                    <ResponsiveContainer width="100%" height={280}>
                      <PieChart>
                        <Pie data={revenueByStatus} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                          {revenueByStatus.map((entry) => (
                            <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                          ))}
                        </Pie>
                        <Tooltip
                          contentStyle={{ background: "rgba(12,13,19,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 }}
                          formatter={(value: number) => formatCurrency(value)}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <EmptyChart />
                  )}
                </CardContent>
              </Card>
            </div>

            <Card className="p-2">
              <CardHeader>
                <CardTitle>Топ проектов по доходу</CardTitle>
              </CardHeader>
              <CardContent>
                {topProjects.length > 0 ? (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={topProjects}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                      <XAxis dataKey="name" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
                      <Tooltip
                        contentStyle={{ background: "rgba(12,13,19,0.95)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, fontSize: 12 }}
                        formatter={(value: number) => [formatCurrency(value), "Доход"]}
                      />
                      <Bar dataKey="revenue" radius={[6, 6, 0, 0]} fill="#8B5CF6" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <EmptyChart />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="calendar">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0">
                <CardTitle>{format(month, "LLLL yyyy", { locale: ru })}</CardTitle>
                <div className="flex gap-1">
                  <Button variant="outline" size="icon" onClick={() => setMonth((m) => subMonths(m, 1))}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={() => setMonth((m) => addMonths(m, 1))}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-7 gap-2 text-center text-xs text-muted-foreground mb-2">
                  {["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"].map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {daysInMonth.map((day) => {
                    const key = format(day, "yyyy-MM-dd");
                    const leads = leadsPerDay.get(key) ?? 0;
                    const intensity = leads / maxLeadsInDay;
                    return (
                      <div
                        key={key}
                        className={cn(
                          "flex aspect-square flex-col items-center justify-center rounded-lg border text-xs",
                          isToday(day) ? "border-blue-400/60" : "border-white/[0.06]",
                          !isSameMonth(day, month) && "opacity-40"
                        )}
                        style={{
                          backgroundColor: leads > 0 ? `rgba(79, 124, 255, ${0.1 + intensity * 0.5})` : "rgba(255,255,255,0.02)",
                        }}
                        title={leads > 0 ? `${leads} лидов` : undefined}
                      >
                        <span className="text-muted-foreground">{format(day, "d")}</span>
                        {leads > 0 && <span className="font-mono font-semibold">{formatNumber(leads)}</span>}
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

function EmptyChart() {
  return <div className="flex h-[280px] items-center justify-center text-sm text-muted-foreground">Пока нет данных</div>;
}
