"use client";

import { useEffect, useState } from "react";
import { Loader2, UserPlus, Check } from "lucide-react";
import { toast } from "sonner";
import { listAssignableUsers, assignProjectMembers } from "@/app/actions/employees";
import { ROLE_LABELS } from "@/lib/permissions";
import { getInitials, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";

interface AssignableUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarColor: string;
}

export function AssignMembersDialog({
  projectId,
  currentMemberIds,
}: {
  projectId: string;
  currentMemberIds: string[];
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState<AssignableUser[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set(currentMemberIds));

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    listAssignableUsers()
      .then((data) => setUsers(data))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
    setSelected(new Set(currentMemberIds));
  }, [open, currentMemberIds]);

  function toggle(userId: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  }

  async function handleSave() {
    setSaving(true);
    const result = await assignProjectMembers(projectId, Array.from(selected));
    setSaving(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Сотрудники назначены на проект");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <UserPlus className="h-4 w-4" />
          Назначить сотрудников
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Назначить сотрудников</DialogTitle>
          <DialogDescription>Выбранные сотрудники увидят этот проект в своём дашборде.</DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">Загрузка...</div>
        ) : (
          <div className="max-h-80 space-y-1 overflow-y-auto no-scrollbar">
            {users.map((u) => {
              const isSelected = selected.has(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => toggle(u.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
                    isSelected ? "border-primary/50 bg-primary/[0.08]" : "border-white/[0.06] hover:bg-white/[0.03]"
                  )}
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback style={{ background: u.avatarColor }}>{getInitials(u.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{u.name}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {u.email} · {ROLE_LABELS[u.role as keyof typeof ROLE_LABELS] ?? u.role}
                    </p>
                  </div>
                  {isSelected && <Check className="h-4 w-4 shrink-0 text-primary" />}
                </button>
              );
            })}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Отмена
          </Button>
          <Button variant="gradient" onClick={handleSave} disabled={saving || loading}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Сохранить
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
