"use client";

import { useEffect, useState } from "react";
import { Settings, Crown, UserMinus, UserPlus, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import {
  getGroupMembers,
  renameGroup,
  updateGroupColor,
  removeGroupMember,
  setGroupAdmin,
  addGroupMembers,
  searchPeople,
} from "@/app/actions/chat";
import { PROJECT_COLORS } from "@/lib/constants";
import { getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";

interface GroupMemberInfo {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  isAdmin: boolean;
  isOnline: boolean;
}

export function GroupInfoDialog({
  groupId,
  groupName,
  onUpdated,
}: {
  groupId: string;
  groupName: string;
  onUpdated: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<GroupMemberInfo[]>([]);
  const [name, setName] = useState(groupName);
  const [saving, setSaving] = useState(false);
  const [addQuery, setAddQuery] = useState("");
  const [candidates, setCandidates] = useState<{ id: string; name: string; avatarColor: string }[]>([]);

  async function refresh() {
    try {
      const data = await getGroupMembers(groupId);
      setMembers(data as GroupMemberInfo[]);
    } catch {
      // ignore transient errors
    }
  }

  useEffect(() => {
    if (open) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    searchPeople(addQuery)
      .then((data) =>
        setCandidates(
          (data as { id: string; name: string; avatarColor: string }[]).filter((c) => !members.some((m) => m.id === c.id))
        )
      )
      .catch(() => setCandidates([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, addQuery, members.length]);

  async function handleRename() {
    if (!name.trim() || name === groupName) return;
    setSaving(true);
    const result = await renameGroup(groupId, name);
    setSaving(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Название обновлено");
    onUpdated();
  }

  async function handleColor(color: string) {
    const result = await updateGroupColor(groupId, color);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    onUpdated();
  }

  async function handleRemoveMember(userId: string) {
    const result = await removeGroupMember(groupId, userId);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    refresh();
  }

  async function handleToggleAdmin(userId: string, isAdmin: boolean) {
    const result = await setGroupAdmin(groupId, userId, !isAdmin);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    refresh();
  }

  async function handleAddMember(userId: string) {
    const result = await addGroupMembers(groupId, [userId]);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    refresh();
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Настройки группы">
          <Settings className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Настройки группы</DialogTitle>
          <DialogDescription>Управляйте участниками, названием и цветом группы.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Название группы</Label>
            <div className="flex gap-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} onBlur={handleRename} />
              {saving && <Loader2 className="h-4 w-4 animate-spin self-center" />}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Цвет группы</Label>
            <div className="flex flex-wrap gap-2">
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => handleColor(c)}
                  className="h-7 w-7 rounded-full transition-transform hover:scale-110"
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Участники ({members.length})</Label>
            <div className="max-h-48 space-y-1 overflow-y-auto no-scrollbar">
              {members.map((m) => (
                <div key={m.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/[0.03]">
                  <div className="relative">
                    <Avatar className="h-7 w-7">
                      <AvatarFallback style={{ background: m.avatarColor }} className="text-[10px]">
                        {getInitials(m.name)}
                      </AvatarFallback>
                    </Avatar>
                    {m.isOnline && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full border border-[#0c0d13] bg-emerald-400" />
                    )}
                  </div>
                  <span className="flex-1 truncate text-sm">{m.name}</span>
                  {m.isAdmin && <Badge variant="default">Админ</Badge>}
                  <button
                    onClick={() => handleToggleAdmin(m.id, m.isAdmin)}
                    className="rounded-md p-1 text-muted-foreground hover:bg-white/[0.06] hover:text-amber-400"
                    title="Назначить/снять админа"
                  >
                    <Crown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => handleRemoveMember(m.id)}
                    className="rounded-md p-1 text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
                    title="Удалить участника"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-1.5">
              <UserPlus className="h-3.5 w-3.5" /> Добавить участника
            </Label>
            <Input value={addQuery} onChange={(e) => setAddQuery(e.target.value)} placeholder="Поиск сотрудников..." />
            {candidates.length > 0 && (
              <div className="max-h-32 space-y-1 overflow-y-auto no-scrollbar rounded-lg border border-white/[0.06] p-1">
                {candidates.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => handleAddMember(c.id)}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-white/[0.04]"
                  >
                    <Avatar className="h-6 w-6">
                      <AvatarFallback style={{ background: c.avatarColor }} className="text-[9px]">
                        {getInitials(c.name)}
                      </AvatarFallback>
                    </Avatar>
                    {c.name}
                    <Check className="ml-auto h-3.5 w-3.5 opacity-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
