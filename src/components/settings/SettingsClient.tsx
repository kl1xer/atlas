"use client";

import { useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { Download, Upload, Save, Loader2, Moon, Sun, Monitor } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { updateProfile } from "@/app/actions/profile";
import { exportBackup, importBackup } from "@/app/actions/backup";
import { formatDate, getInitials, cn } from "@/lib/utils";
import { Header } from "@/components/dashboard/Header";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

export function SettingsClient({ createdAt }: { createdAt: Date | string }) {
  const { data: session, update } = useSession();
  const { theme, setTheme } = useTheme();
  const user = session?.user;

  const [name, setName] = useState(user?.name ?? "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleSaveProfile() {
    setSavingProfile(true);
    const result = await updateProfile({ name });
    setSavingProfile(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    await update({ name });
    toast.success("Профиль обновлён");
  }

  async function handleExport() {
    setExporting(true);
    try {
      const backup = await exportBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `atlas-traffic-backup-${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Резервная копия скачана");
    } finally {
      setExporting(false);
    }
  }

  async function handleImport(file: File) {
    setImporting(true);
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      const result = await importBackup(payload);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success(`Импортировано проектов: ${result.imported}`);
    } catch {
      toast.error("Не удалось прочитать файл резервной копии");
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container max-w-3xl space-y-6 py-8">
        <div>
          <h1 className="font-display text-2xl font-semibold">Настройки</h1>
          <p className="text-sm text-muted-foreground">Профиль, тема и резервное копирование данных</p>
        </div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card>
            <CardHeader>
              <CardTitle>Профиль</CardTitle>
              <CardDescription>Основная информация об аккаунте</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                  <AvatarImage src={user?.image ?? undefined} />
                  <AvatarFallback className="text-lg">{getInitials(user?.name ?? "У А")}</AvatarFallback>
                </Avatar>
                <div className="text-sm text-muted-foreground">
                  <p>{user?.email}</p>
                  <p>В команде с {formatDate(createdAt)}</p>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="settings-name">Имя</Label>
                  <Input id="settings-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input value={user?.email ?? ""} disabled />
                </div>
              </div>

              <Button variant="gradient" onClick={handleSaveProfile} disabled={savingProfile}>
                {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Сохранить
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card>
            <CardHeader>
              <CardTitle>Внешний вид</CardTitle>
              <CardDescription>Выберите тему оформления интерфейса</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                {[
                  { value: "dark", label: "Тёмная", icon: Moon },
                  { value: "light", label: "Светлая", icon: Sun },
                  { value: "system", label: "Системная", icon: Monitor },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    onClick={() => setTheme(opt.value)}
                    className={cn(
                      "flex flex-1 flex-col items-center gap-2 rounded-lg border p-4 transition-colors",
                      theme === opt.value ? "border-primary bg-primary/10" : "border-white/[0.08] hover:bg-white/[0.03]"
                    )}
                  >
                    <opt.icon className="h-5 w-5" />
                    <span className="text-sm">{opt.label}</span>
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card>
            <CardHeader>
              <CardTitle>Резервное копирование</CardTitle>
              <CardDescription>Экспортируйте все проекты и историю лидов в JSON или загрузите резервную копию</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-3">
              <Button variant="outline" onClick={handleExport} disabled={exporting}>
                {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Экспорт резервной копии
              </Button>
              <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={importing}>
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Импортировать резервную копию
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleImport(e.target.files[0])}
              />
            </CardContent>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}
