"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Plus, Calendar, CheckSquare, Paperclip, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { listProjectTasks, createTask } from "@/app/actions/tasks";
import { getProjectMembers } from "@/app/actions/employees";
import { formatDate, getInitials, cn } from "@/lib/utils";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { TaskDetailDialog, type TaskDetail } from "@/components/project/TaskDetailDialog";

const COLUMNS = [
  { status: "TODO", label: "К выполнению" },
  { status: "IN_PROGRESS", label: "В работе" },
  { status: "DONE", label: "Выполнено" },
];

export function TasksSection({ projectId }: { projectId: string }) {
  const [tasks, setTasks] = useState<TaskDetail[] | null>(null);
  const [members, setMembers] = useState<{ id: string; name: string; avatarColor: string }[]>([]);
  const [selectedTask, setSelectedTask] = useState<TaskDetail | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  async function refresh() {
    try {
      const [data, mem] = await Promise.all([listProjectTasks(projectId), getProjectMembers(projectId)]);
      setTasks(data as unknown as TaskDetail[]);
      setMembers(mem as { id: string; name: string; avatarColor: string }[]);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projectId]);

  useEffect(() => {
    if (selectedTask && tasks) {
      const fresh = tasks.find((t) => t.id === selectedTask.id);
      if (fresh) setSelectedTask(fresh);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Задачи</CardTitle>
        <CreateTaskDialog
          projectId={projectId}
          members={members}
          open={createOpen}
          onOpenChange={setCreateOpen}
          onCreated={refresh}
        />
      </CardHeader>
      <CardContent>
        {tasks === null ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-40 rounded-lg" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {COLUMNS.map((col) => {
              const columnTasks = tasks.filter((t) => t.status === col.status);
              return (
                <div key={col.status} className="space-y-2">
                  <p className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {col.label}
                    <span className="rounded-full bg-white/[0.06] px-2 py-0.5">{columnTasks.length}</span>
                  </p>
                  <div className="space-y-2">
                    {columnTasks.map((t, i) => {
                      const done = t.checklistItems.filter((c) => c.isDone).length;
                      const overdue = t.deadline && t.status !== "DONE" && new Date(t.deadline) < new Date();
                      return (
                        <motion.button
                          key={t.id}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.03 }}
                          onClick={() => setSelectedTask(t)}
                          className="w-full rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-left transition-colors hover:bg-white/[0.05]"
                        >
                          <p className="truncate text-sm font-medium">{t.title}</p>
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                            {t.deadline && (
                              <span className={cn("flex items-center gap-1", overdue && "text-red-400")}>
                                <Calendar className="h-3 w-3" /> {formatDate(t.deadline)}
                              </span>
                            )}
                            {t.checklistItems.length > 0 && (
                              <span className="flex items-center gap-1">
                                <CheckSquare className="h-3 w-3" /> {done}/{t.checklistItems.length}
                              </span>
                            )}
                            {t.attachments.length > 0 && (
                              <span className="flex items-center gap-1">
                                <Paperclip className="h-3 w-3" /> {t.attachments.length}
                              </span>
                            )}
                            {t.comments.length > 0 && (
                              <span className="flex items-center gap-1">
                                <MessageSquare className="h-3 w-3" /> {t.comments.length}
                              </span>
                            )}
                          </div>
                          {t.assignee && (
                            <div className="mt-2 flex items-center gap-1.5">
                              <Avatar className="h-5 w-5">
                                <AvatarFallback style={{ background: t.assignee.avatarColor }} className="text-[8px]">
                                  {getInitials(t.assignee.name)}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-[11px] text-muted-foreground">{t.assignee.name}</span>
                            </div>
                          )}
                        </motion.button>
                      );
                    })}
                    {columnTasks.length === 0 && (
                      <p className="rounded-lg border border-dashed border-white/[0.06] py-6 text-center text-xs text-muted-foreground">
                        Пусто
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>

      <TaskDetailDialog
        task={selectedTask}
        members={members}
        open={!!selectedTask}
        onOpenChange={(o) => !o && setSelectedTask(null)}
        onChanged={refresh}
      />
    </Card>
  );
}

function CreateTaskDialog({
  projectId,
  members,
  open,
  onOpenChange,
  onCreated,
}: {
  projectId: string;
  members: { id: string; name: string; avatarColor: string }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [assigneeId, setAssigneeId] = useState("none");
  const [saving, setSaving] = useState(false);

  async function handleCreate() {
    if (!title.trim()) {
      toast.error("Введите название задачи");
      return;
    }
    setSaving(true);
    const result = await createTask({
      projectId,
      title,
      description: description || undefined,
      deadline: deadline ? new Date(deadline) : undefined,
      assigneeId: assigneeId === "none" ? undefined : assigneeId,
    });
    setSaving(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Задача создана");
    setTitle("");
    setDescription("");
    setDeadline("");
    setAssigneeId("none");
    onOpenChange(false);
    onCreated();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="h-3.5 w-3.5" /> Новая задача
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Новая задача</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Название</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Настроить рекламный кабинет" />
          </div>
          <div className="space-y-2">
            <Label>Описание</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Дедлайн</Label>
              <Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Исполнитель</Label>
              <Select value={assigneeId} onValueChange={setAssigneeId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Не назначен</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
