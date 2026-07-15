"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { UserPlus, Loader2, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { inviteEmployee } from "@/app/actions/employees";
import { ASSIGNABLE_ROLES, ROLE_LABELS, type Role } from "@/lib/permissions";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface FormValues {
  email: string;
  role: Role;
}

export function InviteEmployeeDialog({ canInviteAdmin }: { canInviteAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ defaultValues: { role: "EMPLOYEE" } });

  const availableRoles = ASSIGNABLE_ROLES.filter((r) => canInviteAdmin || r !== "ADMIN");

  async function onSubmit(values: FormValues) {
    setLoading(true);
    const result = await inviteEmployee(values);
    setLoading(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    const link = `${window.location.origin}/register?invite=${result.token}`;
    setInviteLink(link);
    toast.success("Приглашение создано");
  }

  async function copyLink() {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      reset();
      setInviteLink(null);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="gradient">
          <UserPlus className="h-4 w-4" />
          Пригласить сотрудника
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Пригласить сотрудника</DialogTitle>
          <DialogDescription>
            Создайте персональную ссылку для регистрации — email и роль будут закреплены за приглашением.
          </DialogDescription>
        </DialogHeader>

        {inviteLink ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] p-3">
              <Input readOnly value={inviteLink} className="font-mono text-xs" />
              <Button variant="outline" size="icon" onClick={copyLink} aria-label="Скопировать">
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Отправьте эту ссылку сотруднику любым удобным способом (мессенджер, email). Она действует один раз.
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => handleOpenChange(false)}>
                Готово
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="invite-email">Email сотрудника</Label>
              <Input id="invite-email" type="email" placeholder="employee@agency.com" {...register("email", { required: true })} />
              {errors.email && <p className="text-xs text-red-400">Введите email</p>}
            </div>
            <div className="space-y-2">
              <Label>Роль</Label>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {availableRoles.map((r) => (
                        <SelectItem key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                Отмена
              </Button>
              <Button type="submit" variant="gradient" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Создать приглашение
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
