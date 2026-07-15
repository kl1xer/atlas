"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Users, Loader2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { addLeadsSchema, type AddLeadsInput } from "@/lib/validations";
import { addLeads } from "@/app/actions/leads";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";

export function AddLeadsDialog({ projectId, pricePerLead }: { projectId: string; pricePerLead: number }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<AddLeadsInput>({
    resolver: zodResolver(addLeadsSchema),
    defaultValues: { projectId },
  });

  const quantity = Number(watch("quantity")) || 0;
  const previewRevenue = quantity * pricePerLead;

  async function onSubmit(values: AddLeadsInput) {
    setLoading(true);
    const result = await addLeads({ ...values, projectId });
    setLoading(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(`Добавлено ${values.quantity} лидов · +${formatCurrency(result.revenue)}`);
    reset({ projectId, quantity: undefined });
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="gradient" size="lg" className="w-full sm:w-auto">
          <Users className="h-5 w-5" />
          Добавить лиды
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Добавить лиды</DialogTitle>
          <DialogDescription>Доход рассчитается автоматически по цене за лид.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="quantity">Количество новых лидов</Label>
            <Input id="quantity" type="number" min="1" placeholder="100" autoFocus {...register("quantity")} />
            {errors.quantity && <p className="text-xs text-red-400">{errors.quantity.message}</p>}
          </div>

          {quantity > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-4 py-3"
            >
              <div className="flex items-center gap-2 text-sm text-emerald-400">
                <TrendingUp className="h-4 w-4" />
                Доход
              </div>
              <span className="font-mono text-lg font-semibold text-emerald-400">
                +{formatCurrency(previewRevenue)}
              </span>
            </motion.div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Отмена
            </Button>
            <Button type="submit" variant="gradient" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Сохранить
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
