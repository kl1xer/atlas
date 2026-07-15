"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Activity as ActivityIcon, Monitor, Smartphone, Tablet, Globe } from "lucide-react";
import { listActivity } from "@/app/actions/activity";
import { ACTIVITY_LABELS } from "@/lib/activity-labels";
import { formatDateTime, getInitials } from "@/lib/utils";
import { Header } from "@/components/dashboard/Header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ActivityRow {
  id: string;
  action: string;
  meta: string | null;
  ip: string | null;
  device: string | null;
  browser: string | null;
  createdAt: string | Date;
  user: { name: string; email: string; avatarColor: string };
}

const ACTION_COLORS: Record<string, "success" | "warning" | "destructive" | "secondary" | "default"> = {
  LOGIN: "success",
  LOGOUT: "secondary",
  REGISTER: "success",
  PROJECT_CREATE: "success",
  PROJECT_UPDATE: "default",
  PROJECT_DELETE: "destructive",
  LEADS_ADD: "default",
  ROLE_CHANGE: "warning",
  USER_BLOCK: "destructive",
  USER_UNBLOCK: "success",
  USER_DELETE: "destructive",
  USER_INVITE: "default",
  FILE_SEND: "secondary",
  GROUP_CREATE: "default",
  MEMBER_ASSIGN: "default",
};

function DeviceIcon({ device }: { device: string | null }) {
  if (device === "Mobile") return <Smartphone className="h-3.5 w-3.5" />;
  if (device === "Tablet") return <Tablet className="h-3.5 w-3.5" />;
  return <Monitor className="h-3.5 w-3.5" />;
}

export function ActivityClient() {
  const [rows, setRows] = useState<ActivityRow[] | null>(null);
  const [actionFilter, setActionFilter] = useState<string>("ALL");

  useEffect(() => {
    listActivity()
      .then((data) => setRows(data as unknown as ActivityRow[]))
      .catch(() => setRows([]));
  }, []);

  const filtered = useMemo(() => {
    if (!rows) return [];
    if (actionFilter === "ALL") return rows;
    return rows.filter((r) => r.action === actionFilter);
  }, [rows, actionFilter]);

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container space-y-6 py-8">
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold">Журнал действий</h1>
            <p className="text-sm text-muted-foreground">Полная история действий команды в системе</p>
          </div>
          <Select value={actionFilter} onValueChange={setActionFilter}>
            <SelectTrigger className="w-[220px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Все действия</SelectItem>
              {Object.entries(ACTIVITY_LABELS).map(([key, label]) => (
                <SelectItem key={key} value={key}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Card className="overflow-hidden">
          {rows === null ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-14 rounded-lg" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
              <ActivityIcon className="mb-3 h-8 w-8" />
              <p className="text-sm">Записей пока нет</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {filtered.map((row, i) => (
                <motion.div
                  key={row.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(i, 15) * 0.015 }}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="h-9 w-9 shrink-0">
                      <AvatarFallback style={{ background: row.user.avatarColor }}>
                        {getInitials(row.user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{row.user.name}</span>
                        <Badge variant={ACTION_COLORS[row.action] ?? "default"}>
                          {ACTIVITY_LABELS[row.action] ?? row.action}
                        </Badge>
                      </div>
                      {row.meta && <p className="truncate text-xs text-muted-foreground">{row.meta}</p>}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-4 text-xs text-muted-foreground">
                    <span>{formatDateTime(row.createdAt)}</span>
                    <span className="flex items-center gap-1">
                      <DeviceIcon device={row.device} /> {row.browser ?? "—"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Globe className="h-3.5 w-3.5" /> {row.ip ?? "—"}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </Card>
      </main>
    </div>
  );
}
