"use client";

import { useRef, useState } from "react";
import { Loader2, Plus, Trash2, Paperclip, Send, X } from "lucide-react";
import { toast } from "sonner";
import {
  updateTask,
  deleteTask,
  addChecklistItem,
  toggleChecklistItem,
  deleteChecklistItem,
  addTaskComment,
  attachTaskFile,
  deleteTaskAttachment,
} from "@/app/actions/tasks";
import { formatDateTime, getInitials, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle as AlertTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";

const STATUS_OPTIONS = [
  { value: "TODO", label: "К выполнению" },
  { value: "IN_PROGRESS", label: "В работе" },
  { value: "DONE", label: "Выполнено" },
];
const MAX_FILE_SIZE = 8 * 1024 * 1024;

export interface TaskDetail {
  id: string;
  title: string;
  description: string | null;
  status: string;
  deadline: string | Date | null;
  assigneeId: string | null;
  assignee: { id: string; name: string; avatarColor: string } | null;
  checklistItems: { id: string; label: string; isDone: boolean }[];
  attachments: { id: string; fileName: string; fileType: string; fileSize: number; dataUrl: string }[];
  comments: { id: string; content: string; createdAt: string | Date; user: { name: string; avatarColor: string } }[];
}

export function TaskDetailDialog({
  task,
  members,
  open,
  onOpenChange,
  onChanged,
}: {
  task: TaskDetail | null;
  members: { id: string; name: string; avatarColor: string }[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onChanged: () => void;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [checklistInput, setChecklistInput] = useState("");
  const [comment, setComment] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!task) return null;

  async function handleFieldSave(field: "title" | "description", value: string) {
    if (!task) return;
    await updateTask(task.id, { [field]: value });
    onChanged();
  }

  async function handleStatusChange(status: string) {
    if (!task) return;
    await updateTask(task.id, { status });
    onChanged();
  }

  async function handleAssigneeChange(assigneeId: string) {
    if (!task) return;
    await updateTask(task.id, { assigneeId: assigneeId === "none" ? null : assigneeId });
    onChanged();
  }

  async function handleDeadlineChange(value: string) {
    if (!task) return;
    await updateTask(task.id, { deadline: value ? new Date(value) : null });
    onChanged();
  }

  async function handleAddChecklist() {
    if (!task || !checklistInput.trim()) return;
    await addChecklistItem(task.id, checklistInput);
    setChecklistInput("");
    onChanged();
  }

  async function handleToggleChecklist(id: string) {
    await toggleChecklistItem(id);
    onChanged();
  }

  async function handleDeleteChecklist(id: string) {
    await deleteChecklistItem(id);
    onChanged();
  }

  async function handleAddComment() {
    if (!task || !comment.trim()) return;
    const result = await addTaskComment(task.id, comment);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    setComment("");
    onChanged();
  }

  async function handleFile(file: File) {
    if (!task) return;
    if (file.size > MAX_FILE_SIZE) {
      toast.error("Файл слишком большой (максимум 8MB)");
      return;
    }
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    const result = await attachTaskFile({
      taskId: task.id,
      fileName: file.name,
      fileType: file.type || "application/octet-stream",
      fileSize: file.size,
      dataUrl,
    });
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    onChanged();
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleDeleteTask() {
    if (!task) return;
    const result = await deleteTask(task.id);
    setDeleteConfirm(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Задача удалена");
    onOpenChange(false);
    onChanged();
  }

  const doneCount = task.checklistItems.filter((c) => c.isDone).length;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onBlur={() => handleFieldSave("title", title)}
                className="border-none bg-transparent px-0 text-lg font-display font-semibold focus-visible:ring-0"
              />
            </DialogTitle>
          </DialogHeader>

          <div className="max-h-[70vh] space-y-5 overflow-y-auto no-scrollbar pr-1">
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => handleFieldSave("description", description)}
              placeholder="Описание задачи..."
              className="min-h-[70px]"
            />

            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Статус</Label>
                <Select value={task.status} onValueChange={handleStatusChange}>
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Исполнитель</Label>
                <Select value={task.assigneeId ?? "none"} onValueChange={handleAssigneeChange}>
                  <SelectTrigger className="h-9 text-sm">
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
              <div className="space-y-1.5">
                <Label className="text-xs">Дедлайн</Label>
                <Input
                  type="date"
                  defaultValue={task.deadline ? new Date(task.deadline).toISOString().slice(0, 10) : ""}
                  onChange={(e) => handleDeadlineChange(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center justify-between text-xs">
                Чек-лист
                {task.checklistItems.length > 0 && (
                  <span className="text-muted-foreground">
                    {doneCount}/{task.checklistItems.length}
                  </span>
                )}
              </Label>
              <div className="space-y-1">
                {task.checklistItems.map((item) => (
                  <div key={item.id} className="flex items-center gap-2 rounded-md px-2 py-1 hover:bg-white/[0.03]">
                    <input
                      type="checkbox"
                      checked={item.isDone}
                      onChange={() => handleToggleChecklist(item.id)}
                      className="h-4 w-4 rounded border-white/20 bg-transparent accent-blue-500"
                    />
                    <span className={cn("flex-1 text-sm", item.isDone && "text-muted-foreground line-through")}>
                      {item.label}
                    </span>
                    <button onClick={() => handleDeleteChecklist(item.id)} className="text-muted-foreground hover:text-red-400">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={checklistInput}
                  onChange={(e) => setChecklistInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddChecklist()}
                  placeholder="Добавить пункт..."
                  className="h-8 text-sm"
                />
                <Button size="sm" variant="outline" onClick={handleAddChecklist}>
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-1.5 text-xs">
                <Paperclip className="h-3.5 w-3.5" /> Вложения
              </Label>
              {task.attachments.length > 0 && (
                <div className="space-y-1">
                  {task.attachments.map((a) => (
                    <div key={a.id} className="flex items-center justify-between rounded-md bg-white/[0.03] px-2 py-1.5 text-xs">
                      <a href={a.dataUrl} download={a.fileName} className="truncate hover:text-blue-400">
                        {a.fileName}
                      </a>
                      <button
                        onClick={async () => {
                          await deleteTaskAttachment(a.id);
                          onChanged();
                        }}
                        className="text-muted-foreground hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                <Paperclip className="h-3.5 w-3.5" /> Прикрепить файл
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
              />
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Комментарии</Label>
              <div className="max-h-40 space-y-2 overflow-y-auto no-scrollbar">
                {task.comments.map((c) => (
                  <div key={c.id} className="flex items-start gap-2 text-xs">
                    <Avatar className="h-6 w-6 shrink-0">
                      <AvatarFallback style={{ background: c.user.avatarColor }} className="text-[9px]">
                        {getInitials(c.user.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p>
                        <span className="font-medium">{c.user.name}</span>{" "}
                        <span className="text-muted-foreground">{formatDateTime(c.createdAt)}</span>
                      </p>
                      <p className="text-muted-foreground">{c.content}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                  placeholder="Написать комментарий..."
                  className="h-8 text-sm"
                />
                <Button size="sm" variant="outline" onClick={handleAddComment}>
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <Button variant="outline" className="w-full text-red-400 hover:text-red-400" onClick={() => setDeleteConfirm(true)}>
              <Trash2 className="h-4 w-4" /> Удалить задачу
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertTitle>Удалить задачу «{task.title}»?</AlertTitle>
            <AlertDialogDescription>Это действие необратимо.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteTask}>
              <Loader2 className="hidden h-4 w-4 animate-spin" /> Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
