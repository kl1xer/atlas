"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Plus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { createProjectSchema, type CreateProjectInput } from "@/lib/validations";
import { createProject } from "@/app/actions/projects";
import { PROJECT_COLORS } from "@/lib/constants";
import { cn } from "@/lib/utils";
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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function CreateProjectDialog() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      status: "ACTIVE",
      color: PROJECT_COLORS[0],
      startDate: new Date(),
      tags: [],
    },
  });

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

  async function onSubmit(values: CreateProjectInput) {
    setLoading(true);
    const result = await createProject({ ...values, tags });
    setLoading(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(`Проект «${values.name}» создан`);
    reset();
    setTags([]);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button id="create-project-trigger" variant="gradient">
          <Plus className="h-4 w-4" />
          Создать проект
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Новый проект</DialogTitle>
          <DialogDescription>Добавьте проект и начните отслеживать лиды и доход.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label htmlFor="name">Название проекта</Label>
              <Input id="name" placeholder="Facebook Ads — E-commerce" {...register("name")} />
              {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="client">Клиент</Label>
              <Input id="client" placeholder="ООО «Ромашка»" {...register("client")} />
              {errors.client && <p className="text-xs text-red-400">{errors.client.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="pricePerLead">Цена за лид ($)</Label>
              <Input id="pricePerLead" type="number" step="0.01" min="0" placeholder="0.70" {...register("pricePerLead")} />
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
                      <SelectValue placeholder="Выберите статус" />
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
              <Label htmlFor="startDate">Дата начала</Label>
              <Input
                id="startDate"
                type="date"
                defaultValue={new Date().toISOString().slice(0, 10)}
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
                <motion.div layout className="flex flex-wrap gap-2 pt-1">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-3 py-1 text-xs"
                    >
                      {tag}
                      <button type="button" onClick={() => removeTag(tag)} className="hover:text-red-400">
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </motion.div>
              )}
            </div>

            <div className="space-y-2 col-span-2">
              <Label htmlFor="notes">Заметки</Label>
              <Textarea id="notes" placeholder="Дополнительная информация о проекте..." {...register("notes")} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" variant="gradient" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Создать проект
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
