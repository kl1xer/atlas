"use client";

import { motion } from "framer-motion";
import { DollarSign, FolderKanban, Users, Gauge, Trophy, Clock } from "lucide-react";
import type { DashboardStats } from "@/types";
import { formatCurrency, formatNumber, timeAgo } from "@/lib/utils";
import { Card } from "@/components/ui/card";

export function StatsCards({ stats }: { stats: DashboardStats }) {
  const items = [
    {
      label: "Общий доход",
      value: formatCurrency(stats.totalRevenue),
      icon: DollarSign,
      accent: "from-blue-500/20 to-blue-500/0",
    },
    {
      label: "Проектов",
      value: formatNumber(stats.totalProjects),
      icon: FolderKanban,
      accent: "from-violet-500/20 to-violet-500/0",
    },
    {
      label: "Всего лидов",
      value: formatNumber(stats.totalLeads),
      icon: Users,
      accent: "from-emerald-500/20 to-emerald-500/0",
    },
    {
      label: "Средняя цена лида",
      value: formatCurrency(stats.avgLeadPrice),
      icon: Gauge,
      accent: "from-amber-500/20 to-amber-500/0",
    },
    {
      label: "Лучший проект",
      value: stats.bestProject ? stats.bestProject.name : "—",
      sub: stats.bestProject ? formatCurrency(stats.bestProject.revenue) : undefined,
      icon: Trophy,
      accent: "from-pink-500/20 to-pink-500/0",
    },
    {
      label: "Обновлено",
      value: stats.lastUpdate ? timeAgo(stats.lastUpdate) : "—",
      icon: Clock,
      accent: "from-cyan-500/20 to-cyan-500/0",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
      {items.map((item, i) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: i * 0.05 }}
        >
          <Card className={`relative overflow-hidden p-4 bg-gradient-to-br ${item.accent}`}>
            <item.icon className="h-4 w-4 text-muted-foreground" />
            <p className="mt-3 truncate font-mono text-xl font-semibold">{item.value}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{item.label}</p>
            {item.sub && <p className="text-[11px] text-blue-400">{item.sub}</p>}
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
