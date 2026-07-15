"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Users, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { searchPeople, getOrCreateConversation, createGroup } from "@/app/actions/chat";
import { getInitials, isOnline, cn } from "@/lib/utils";
import { PROJECT_COLORS } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { SelectedThread } from "@/components/chat/types";

interface Person {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
  lastSeenAt: string | Date;
}

export function NewChatDialog({
  onCreated,
  onSelect,
}: {
  onCreated: () => void;
  onSelect: (thread: SelectedThread) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [loading, setLoading] = useState(false);

  const [groupName, setGroupName] = useState("");
  const [groupColor, setGroupColor] = useState(PROJECT_COLORS[1]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [creatingGroup, setCreatingGroup] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    searchPeople(query)
      .then((data) => setPeople(data as Person[]))
      .catch(() => setPeople([]))
      .finally(() => setLoading(false));
  }, [open, query]);

  async function startDm(personId: string, name: string, avatarColor: string) {
    const conversationId = await getOrCreateConversation(personId);
    onSelect({ type: "dm", id: conversationId, title: name, avatarColor, otherUserId: personId });
    onCreated();
    setOpen(false);
  }

  function toggleMember(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleCreateGroup() {
    if (!groupName.trim()) {
      toast.error("Введите название группы");
      return;
    }
    setCreatingGroup(true);
    const result = await createGroup({ name: groupName, memberIds: Array.from(selectedIds), avatarColor: groupColor });
    setCreatingGroup(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    onSelect({ type: "group", id: result.groupId, title: groupName, avatarColor: groupColor });
    onCreated();
    setOpen(false);
    setGroupName("");
    setSelectedIds(new Set());
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Новый чат">
          <Plus className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Новый чат</DialogTitle>
          <DialogDescription>Начните личный диалог или создайте групповой чат.</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="dm">
          <TabsList className="w-full">
            <TabsTrigger value="dm" className="flex-1">
              Личный чат
            </TabsTrigger>
            <TabsTrigger value="group" className="flex-1">
              Группа
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dm" className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск сотрудников..." className="pl-9" />
            </div>
            <div className="max-h-72 space-y-1 overflow-y-auto no-scrollbar">
              {loading ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Загрузка...</p>
              ) : people.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">Никого не найдено</p>
              ) : (
                people.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => startDm(p.id, p.name, p.avatarColor)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-white/[0.04]"
                  >
                    <div className="relative">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback style={{ background: p.avatarColor }}>{getInitials(p.name)}</AvatarFallback>
                      </Avatar>
                      {isOnline(p.lastSeenAt) && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0c0d13] bg-emerald-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm">{p.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{p.email}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="group" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="group-name">Название группы</Label>
              <Input id="group-name" value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="Отдел трафика" />
            </div>
            <div className="space-y-2">
              <Label>Цвет группы</Label>
              <div className="flex flex-wrap gap-2">
                {PROJECT_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setGroupColor(c)}
                    className={cn(
                      "h-7 w-7 rounded-full transition-transform hover:scale-110",
                      groupColor === c && "ring-2 ring-offset-2 ring-offset-[#0c0d13] ring-white"
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Участники</Label>
              <div className="max-h-48 space-y-1 overflow-y-auto no-scrollbar rounded-lg border border-white/[0.06] p-1">
                {people.map((p) => {
                  const checked = selectedIds.has(p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => toggleMember(p.id)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors",
                        checked ? "bg-primary/[0.1]" : "hover:bg-white/[0.04]"
                      )}
                    >
                      <Avatar className="h-7 w-7">
                        <AvatarFallback style={{ background: p.avatarColor }} className="text-[10px]">
                          {getInitials(p.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="flex-1 truncate text-sm">{p.name}</span>
                      {checked && <Check className="h-4 w-4 text-primary" />}
                    </button>
                  );
                })}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Отмена
              </Button>
              <Button variant="gradient" onClick={handleCreateGroup} disabled={creatingGroup}>
                {creatingGroup ? <Loader2 className="h-4 w-4 animate-spin" /> : <Users className="h-4 w-4" />}
                Создать группу
              </Button>
            </DialogFooter>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
