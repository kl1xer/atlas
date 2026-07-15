"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { createClient, updateClient, type ClientInput } from "@/app/actions/clients";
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
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";

const CURRENCIES = ["USD", "EUR", "RUB", "UAH", "GBP", "KZT"];

const emptyForm: ClientInput = {
  company: "",
  contactName: "",
  telegram: "",
  discord: "",
  email: "",
  country: "",
  currency: "USD",
  notes: "",
};

export function ClientFormDialog({
  onSaved,
  editing,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}: {
  onSaved: () => void;
  editing?: { id: string } & ClientInput;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const isControlled = controlledOpen !== undefined;
  const [internalOpen, setInternalOpen] = useState(false);
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? setControlledOpen! : setInternalOpen;

  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<ClientInput>(editing ?? emptyForm);

  useEffect(() => {
    if (open) setForm(editing ?? emptyForm);
  }, [open, editing]);

  function set<K extends keyof ClientInput>(key: K, value: ClientInput[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSave() {
    if (!form.company.trim()) {
      toast.error("Введите название компании");
      return;
    }
    setSaving(true);
    const result = editing ? await updateClient(editing.id, form) : await createClient(form);
    setSaving(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(editing ? "Клиент обновлён" : "Клиент добавлен");
    setOpen(false);
    onSaved();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!isControlled && (
        <DialogTrigger asChild>
          {trigger ?? (
            <Button variant="gradient">
              <Plus className="h-4 w-4" /> Добавить клиента
            </Button>
          )}
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{editing ? "Редактировать клиента" : "Новый клиент"}</DialogTitle>
          <DialogDescription>Контакты и данные компании-клиента.</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2 space-y-2">
            <Label>Компания</Label>
            <Input value={form.company} onChange={(e) => set("company", e.target.value)} placeholder="ООО «Ромашка»" />
          </div>
          <div className="space-y-2">
            <Label>Контактное лицо</Label>
            <Input value={form.contactName} onChange={(e) => set("contactName", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Telegram</Label>
            <Input value={form.telegram} onChange={(e) => set("telegram", e.target.value)} placeholder="@username" />
          </div>
          <div className="space-y-2">
            <Label>Discord</Label>
            <Input value={form.discord} onChange={(e) => set("discord", e.target.value)} placeholder="username#0000" />
          </div>
          <div className="space-y-2">
            <Label>Страна</Label>
            <Input value={form.country} onChange={(e) => set("country", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Валюта</Label>
            <Select value={form.currency} onValueChange={(v) => set("currency", v)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 space-y-2">
            <Label>Заметки</Label>
            <Textarea value={form.notes} onChange={(e) => set("notes", e.target.value)} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Отмена
          </Button>
          <Button variant="gradient" onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Сохранить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
