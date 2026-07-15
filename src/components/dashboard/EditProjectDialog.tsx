"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { updateProjectSchema, type UpdateProjectInput } from "@/lib/validations";
import { updateProject } from "@/app/actions/projects";
import { PROJECT_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { ProjectSummary } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function EditProjectDialog({
  project,
  open,
  onOpenChange,
}: {
  project: ProjectSummary;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>(project.tags.map((t) => t.label));

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<UpdateProjectInput>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: {
      id: project.id,
      name: project.name,
      client: project.client,
      pricePerLead: project.pricePerLead,
      status: project.status,
      startDate: project.startDate,
      notes: project.notes ?? "",
      color: project.color,
      tags: project.tags.map((t) => t.label),
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        id: project.id,
        name: project.name,
        client: project.client,
        pricePerLead: project.pricePerLead,
        status: project.status,
        startDate: project.startDate,
        notes: project.notes ?? "",
        color: project.color,
        tags: project.tags.map((t) => t.label),
      });
      setTags(project.tags.map((t) => t.label));
    }
  }, [open, project, reset]);

  const color = watch("color");

  function addTag() {
    const value = tagInput.trim();
    if (!value || tags.includes(value)) return;
    const next = [...tags, value];
    setTags(next);
    setValue("tags", next);
    setTagInput("");
  }

  function removeTag(tag: string) {
    const next = tags.filter((t) => t !== tag);
    setTags(next);
    setValue("tags", next);
  }

  async function onSubmit(values: UpdateProjectInput) {
    setLoading(true);
    const result = await updateProject({ ...values, tags });
    setLoading(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Проект обновлён");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Редактировать проект</DialogTitle>
          <DialogDescription>Изменения пересчитают статистику автоматически.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label htmlFor="edit-name">Название проекта</Label>
              <Input id="edit-name" {...register("name")} />
              {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-client">Клиент</Label>
              <Input id="edit-client" {...register("client")} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-price">Цена за лид ($)</Label>
              <Input id="edit-price" type="number" step="0.01" min="0" {...register("pricePerLead")} />
              {errors.pricePerLead && <p className="text-xs text-red-400">{errors.pricePerLead.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Статус</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Работает</SelectItem>
                      <SelectItem value="PAUSED">Пауза</SelectItem>
                      <SelectItem value="COMPLETED">Завершен</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-date">Дата начала</Label>
              <Input
                id="edit-date"
                type="date"
                defaultValue={new Date(project.startDate).toISOString().slice(0, 10)}
                {...register("startDate")}
              />
            </div>

            <div className="space-y-2 col-span-2">
              <Label>Цвет проекта</Label>
              <div className="flex flex-wrap gap-2">
                {PROJECT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setValue("color", c)}
                    className={cn(
                      "h-7 w-7 rounded-full transition-transform hover:scale-110",
                      color === c && "ring-2 ring-offset-2 ring-offset-[#0c0d13] ring-white"
                    )}
                    style={{ backgroundColor: c }}
                    aria-label={`Цвет ${c}`}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2 col-span-2">
              <Label>Теги</Label>
              <div className="flex gap-2">
                <Input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag();
                    }
                  }}
                  placeholder="Добавьте тег и нажмите Enter"
                />
                <Button type="button" variant="outline" onClick={addTag}>
                  Добавить
                </Button>
              </div>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {tags.map((tag) => (
                    <span key={tag} className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1 text-xs">
                      {tag}
                      <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-400">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="edit-notes">Заметки</Label>
              <Textarea id="edit-notes" {...register("notes")} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Отмена
            </Button>
            <Button type="submit" variant="gradient" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Сохранить изменения
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
