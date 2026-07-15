"use client";

import { useMemo } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { formatCurrency, formatNumber, formatDate } from "@/lib/utils";
import type { ProjectWithRelations } from "@/types";

type LeadEntryLite = { createdAt: Date | string; quantity: number; revenue: number };

export function ChartsSection({
  projects,
}: {
  projects: Array<{ id: string; name: string; color: string; totalRevenue: number; leadEntries: LeadEntryLite[] }>;
}) {
  const timeline = useMemo(() => {
    const allEntries = projects
      .flatMap((p) => p.leadEntries)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    let cumulativeRevenue = 0;
    let cumulativeLeads = 0;

    const byDate = new Map<string, { date: string; revenue: number; leads: number; cumulativeRevenue: number; cumulativeLeads: number }>();

    for (const entry of allEntries) {
      const key = formatDate(entry.createdAt);
      cumulativeRevenue += entry.revenue;
      cumulativeLeads += entry.quantity;

      const existing = byDate.get(key);
      if (existing) {
        existing.revenue += entry.revenue;
        existing.leads += entry.quantity;
        existing.cumulativeRevenue = cumulativeRevenue;
        existing.cumulativeLeads = cumulativeLeads;
      } else {
        byDate.set(key, {
          date: key,
          revenue: entry.revenue,
          leads: entry.quantity,
          cumulativeRevenue,
          cumulativeLeads,
        });
      }
    }

    return Array.from(byDate.values());
  }, [projects]);

  const byProject = useMemo(
    () =>
      projects
        .map((p) => ({ name: p.name, revenue: p.totalRevenue, color: p.color }))
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 8),
    [projects]
  );

  const hasData = timeline.length > 0;

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2 p-2">
        <CardHeader>
          <CardTitle>Рост прибыли и лидов</CardTitle>
        </CardHeader>
        <CardContent>
          {hasData ? (
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={timeline}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4F7CFF" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#4F7CFF" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="leadsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#8B5CF6" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#8B5CF6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="revenue" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} width={60} />
                <YAxis yAxisId="leads" orientation="right" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
                <Tooltip
                  contentStyle={{
                    background: "rgba(12,13,19,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(value: number, name: string) =>
                    name === "cumulativeRevenue" ? [formatCurrency(value), "Доход"] : [formatNumber(value), "Лиды"]
                  }
                />
                <Area
                  yAxisId="revenue"
                  type="monotone"
                  dataKey="cumulativeRevenue"
                  stroke="#4F7CFF"
                  fill="url(#revenueFill)"
                  strokeWidth={2}
                />
                <Area
                  yAxisId="leads"
                  type="monotone"
                  dataKey="cumulativeLeads"
                  stroke="#8B5CF6"
                  fill="url(#leadsFill)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty />
          )}
        </CardContent>
      </Card>

      <Card className="p-2">
        <CardHeader>
          <CardTitle>Доход по проектам</CardTitle>
        </CardHeader>
        <CardContent>
          {byProject.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={byProject} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  tick={{ fill: "rgba(255,255,255,0.6)", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  width={90}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(12,13,19,0.95)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                  formatter={(value: number) => [formatCurrency(value), "Доход"]}
                />
                <Bar dataKey="revenue" radius={[0, 6, 6, 0]}>
                  {byProject.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ChartEmpty() {
  return (
    <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">
      Добавьте лиды, чтобы увидеть графику
    </div>
  );
}
