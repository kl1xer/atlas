"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { motion } from "framer-motion";
import { Radar, Loader2, ShieldAlert, MailCheck } from "lucide-react";
import { toast } from "sonner";
import { registerSchema, type RegisterInput } from "@/lib/validations";
import { registerUser, hasAnyUsers, checkInviteToken } from "@/app/actions/auth";
import { ROLE_LABELS } from "@/lib/permissions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("invite") ?? "";

  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);
  const [mode, setMode] = useState<"first-owner" | "invite-valid" | "invite-invalid" | "closed">("closed");
  const [inviteInfo, setInviteInfo] = useState<{ email: string; role: string } | null>(null);

  useEffect(() => {
    (async () => {
      if (inviteToken) {
        const result = await checkInviteToken(inviteToken);
        if (result.valid) {
          setMode("invite-valid");
          setInviteInfo({ email: result.email, role: result.role });
        } else {
          setMode("invite-invalid");
        }
      } else {
        const anyUsers = await hasAnyUsers();
        setMode(anyUsers ? "closed" : "first-owner");
      }
      setChecking(false);
    })();
  }, [inviteToken]);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema) });

  useEffect(() => {
    if (inviteInfo?.email) setValue("email", inviteInfo.email);
  }, [inviteInfo, setValue]);

  async function onSubmit(values: RegisterInput) {
    setLoading(true);
    const result = await registerUser({ ...values, inviteToken: inviteToken || undefined });

    if (!result.success) {
      setLoading(false);
      toast.error(result.error);
      return;
    }

    const signInResult = await signIn("credentials", {
      email: values.email,
      password: values.password,
      redirect: false,
    });
    setLoading(false);

    if (signInResult?.error) {
      toast.success("Аккаунт создан, теперь войдите");
      router.push("/login");
      return;
    }

    toast.success("Добро пожаловать в Atlas Traffic");
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden px-4">
      <div className="absolute inset-0 bg-grid-pattern bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)]" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative w-full max-w-md"
      >
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 shadow-lg shadow-blue-500/30">
            <Radar className="h-6 w-6 text-white" />
          </div>
          <h1 className="font-display text-2xl font-semibold">Создать аккаунт</h1>
          <p className="mt-1 text-sm text-muted-foreground">Запустите Atlas Traffic для своего агентства</p>
        </div>

        {checking ? (
          <div className="glass rounded-2xl p-8 text-center text-sm text-muted-foreground">Проверяем приглашение...</div>
        ) : mode === "closed" ? (
          <div className="glass rounded-2xl p-8 text-center">
            <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-amber-400" />
            <h2 className="font-display text-lg font-semibold">Регистрация только по приглашению</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              У агентства уже есть команда в Atlas Traffic. Попросите владельца или администратора пригласить вас со
              страницы «Сотрудники» — вы получите персональную ссылку для регистрации.
            </p>
          </div>
        ) : mode === "invite-invalid" ? (
          <div className="glass rounded-2xl p-8 text-center">
            <ShieldAlert className="mx-auto mb-3 h-8 w-8 text-red-400" />
            <h2 className="font-display text-lg font-semibold">Ссылка недействительна</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Это приглашение уже использовано или больше не действительно. Запросите новую ссылку у администратора.
            </p>
          </div>
        ) : (
          <div className="glass rounded-2xl p-8 shadow-2xl shadow-black/40 signal-line">
            {mode === "invite-valid" && inviteInfo && (
              <div className="mb-5 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2 text-xs text-emerald-400">
                <MailCheck className="h-4 w-4 shrink-0" />
                Приглашение подтверждено · роль{" "}
                <Badge variant="success">{ROLE_LABELS[inviteInfo.role as keyof typeof ROLE_LABELS] ?? inviteInfo.role}</Badge>
              </div>
            )}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="name">Имя</Label>
                <Input id="name" placeholder="Ваше имя" {...register("name")} />
                {errors.name && <p className="text-xs text-red-400">{errors.name.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@agency.com"
                  disabled={mode === "invite-valid"}
                  {...register("email")}
                />
                {errors.email && <p className="text-xs text-red-400">{errors.email.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Пароль</Label>
                <Input id="password" type="password" placeholder="••••••••" {...register("password")} />
                {errors.password && <p className="text-xs text-red-400">{errors.password.message}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Подтвердите пароль</Label>
                <Input id="confirmPassword" type="password" placeholder="••••••••" {...register("confirmPassword")} />
                {errors.confirmPassword && <p className="text-xs text-red-400">{errors.confirmPassword.message}</p>}
              </div>
              <Button type="submit" variant="gradient" size="lg" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Создать аккаунт
              </Button>
            </form>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Уже есть аккаунт?{" "}
          <Link href="/login" className="font-medium text-blue-400 hover:text-blue-300 transition-colors">
            Войти
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
