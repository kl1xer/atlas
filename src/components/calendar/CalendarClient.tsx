"use client";

import { useEffect, useMemo, useState } from "react";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  format,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
  isSameDay,
} from "date-fns";
import { ru } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus, Trash2, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { getCalendarItems, createCalendarEvent, deleteCalendarEvent, type CalendarItem } from "@/app/actions/calendar";
import { cn } from "@/lib/utils";
import { Header } from "@/components/dashboard/Header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";

const TYPE_LABELS: Record<string, string> = {
  TASK_DEADLINE: "Дедлайн задачи",
  MEETING: "Встреча",
  REMINDER: "Напоминание",
  PAYOUT: "Выплата",
};

export function CalendarClient() {
  const [month, setMonth] = useState(new Date());
  const [items, setItems] = useState<CalendarItem[] | null>(null);
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const monthStart = useMemo(() => startOfMonth(month), [month]);
  const monthEnd = useMemo(() => endOfMonth(month), [month]);
  const daysInMonth = useMemo(() => eachDayOfInterval({ start: monthStart, end: monthEnd }), [monthStart, monthEnd]);

  async function refresh() {
    try {
      const data = await getCalendarItems(monthStart, monthEnd);
      setItems(data);
    } catch {
      setItems([]);
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  const itemsByDay = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const item of items ?? []) {
      const key = format(new Date(item.date), "yyyy-MM-dd");
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return map;
  }, [items]);

  const selectedItems = selectedDay ? itemsByDay.get(format(selectedDay, "yyyy-MM-dd")) ?? [] : [];

  async function handleDelete(item: CalendarItem) {
    if (!item.id.startsWith("event-")) {
      toast.error("Можно удалять только встречи и напоминания");
      return;
    }
    const result = await deleteCalendarEvent(item.id.replace("event-", ""));
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    refresh();
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container space-y-6 py-8">
        <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold">Календарь</h1>
            <p className="text-sm text-muted-foreground">Дедлайны, встречи, выплаты и напоминания</p>
          </div>
          <CreateEventDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={refresh} defaultDate={selectedDay} />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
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
                  const dayItems = itemsByDay.get(key) ?? [];
                  const isSelected = selectedDay && isSameDay(day, selectedDay);
                  return (
                    <button
                      key={key}
                      onClick={() => setSelectedDay(day)}
                      className={cn(
                        "flex aspect-square flex-col items-start gap-0.5 rounded-lg border p-1.5 text-left transition-colors",
                        isToday(day) ? "border-blue-400/60" : "border-white/[0.06]",
                        isSelected && "bg-primary/[0.1] border-primary/50",
                        !isSameMonth(day, month) && "opacity-30"
                      )}
                    >
                      <span className="text-xs text-muted-foreground">{format(day, "d")}</span>
                      <div className="flex flex-wrap gap-0.5">
                        {dayItems.slice(0, 4).map((item) => (
                          <span
                            key={item.id}
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ background: item.color }}
                            title={item.title}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{selectedDay ? format(selectedDay, "d MMMM yyyy", { locale: ru }) : "Выберите день"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {!selectedDay ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground">
                  <CalendarClock className="h-8 w-8" />
                  <p className="text-sm">Нажмите на день в календаре</p>
                </div>
              ) : selectedItems.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">Ничего не запланировано</p>
              ) : (
                selectedItems.map((item) => (
                  <div key={item.id} className="flex items-start justify-between gap-2 rounded-lg border border-white/[0.06] p-3">
                    <div className="min-w-0">
                      <span
                        className="mb-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{ background: `${item.color}22`, color: item.color }}
                      >
                        {TYPE_LABELS[item.type] ?? item.type}
                      </span>
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      {item.meta && <p className="truncate text-xs text-muted-foreground">{item.meta}</p>}
                    </div>
                    {item.id.startsWith("event-") && (
                      <button onClick={() => handleDelete(item)} className="shrink-0 text-muted-foreground hover:text-red-400">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))
              )}
              {selectedDay && (
                <Button variant="outline" size="sm" className="w-full" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Добавить событие
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

function CreateEventDialog({
  open,
  onOpenChange,
  onCreated,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
  defaultDate: Date | null;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<"MEETING" | "REMINDER">("MEETING");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setDate((defaultDate ?? new Date()).toISOString().slice(0, 10));
  }, [open, defaultDate]);

  async function handleCreate() {
    if (!title.trim() || !date) {
      toast.error("Заполните название и дату");
      return;
    }
    setSaving(true);
    const result = await createCalendarEvent({ title, type, date: new Date(date), notes: notes || undefined });
    setSaving(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Событие добавлено");
    setTitle("");
    setNotes("");
    onOpenChange(false);
    onCreated();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="gradient">
          <Plus className="h-4 w-4" /> Добавить событие
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Новое событие</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Название</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Созвон с клиентом" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Тип</Label>
              <Select value={type} onValueChange={(v) => setType(v as "MEETING" | "REMINDER")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MEETING">Встреча</SelectItem>
                  <SelectItem value="REMINDER">Напоминание</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Дата</Label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Заметки</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Отмена
          </Button>
          <Button variant="gradient" onClick={handleCreate} disabled={saving}>
            Создать
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
