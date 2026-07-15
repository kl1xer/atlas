"use client";

import { motion } from "framer-motion";
import { Radar } from "lucide-react";
import { CreateProjectDialog } from "@/components/dashboard/CreateProjectDialog";

export function EmptyState({ filtered, canCreate = true }: { filtered?: boolean; canCreate?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-white/[0.02] py-20 text-center"
    >
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/[0.04]">
        <Radar className="h-7 w-7 text-muted-foreground" />
      </div>
      <h3 className="font-display text-lg font-semibold">
        {filtered ? "Ничего не найдено" : "Пока нет проектов"}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {filtered
          ? "Попробуйте изменить фильтры или очистить поиск."
          : canCreate
          ? "Создайте первый проект, чтобы начать отслеживать лиды и доход агентства."
          : "Пока вам не назначили ни одного проекта. Обратитесь к владельцу или администратору агентства."}
      </p>
      {!filtered && canCreate && (
        <div className="mt-6">
          <CreateProjectDialog />
        </div>
      )}
    </motion.div>
  );
}
