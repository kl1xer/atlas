"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search, Users, X } from "lucide-react";
import { getInitials, cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { NewChatDialog } from "@/components/chat/NewChatDialog";
import { FavoritesDialog } from "@/components/chat/FavoritesDialog";
import type { Dialog, SelectedThread, MessageSearchResult } from "@/components/chat/types";

function shortTime(date: string | Date) {
  const d = new Date(date);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(d);
  }
  return new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit" }).format(d);
}

export function DialogSidebar({
  dialogs,
  selected,
  onSelect,
  onDialogsChanged,
  onMessageSearch,
  messageResults,
  onOpenSearchResult,
}: {
  dialogs: Dialog[] | null;
  selected: SelectedThread | null;
  onSelect: (thread: SelectedThread) => void;
  onDialogsChanged: () => void;
  onMessageSearch: (query: string) => void;
  messageResults: MessageSearchResult[] | null;
  onOpenSearchResult: (result: MessageSearchResult) => void;
}) {
  const [query, setQuery] = useState("");

  const filteredDialogs = useMemo(() => {
    if (!dialogs) return [];
    if (!query.trim()) return dialogs;
    const q = query.toLowerCase();
    return dialogs.filter((d) => d.title.toLowerCase().includes(q));
  }, [dialogs, query]);

  function handleQueryChange(value: string) {
    setQuery(value);
    onMessageSearch(value);
  }

  return (
    <div className="flex h-full min-h-0 flex-col rounded-2xl border border-white/[0.08] bg-white/[0.02]">
      <div className="space-y-3 border-b border-white/[0.06] p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold">Чат</h2>
          <div className="flex items-center gap-1">
            <FavoritesDialog />
            <NewChatDialog onCreated={onDialogsChanged} onSelect={onSelect} />
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Поиск диалогов и сообщений..."
            className="pl-9"
          />
          {query && (
            <button
              onClick={() => handleQueryChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar">
        {messageResults !== null ? (
          <div className="p-2">
            <p className="px-2 py-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Сообщения ({messageResults.length})
            </p>
            {messageResults.length === 0 ? (
              <p className="px-2 py-4 text-sm text-muted-foreground">Ничего не найдено</p>
            ) : (
              messageResults.map((r) => (
                <button
                  key={r.id}
                  onClick={() => onOpenSearchResult(r)}
                  className="flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors hover:bg-white/[0.04]"
                >
                  <span className="text-xs font-medium text-blue-400">{r.threadTitle}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    <span className="text-foreground">{r.senderName}:</span> {r.content}
                  </span>
                </button>
              ))
            )}
          </div>
        ) : dialogs === null ? (
          <div className="space-y-2 p-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-14 rounded-lg" />
            ))}
          </div>
        ) : filteredDialogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-muted-foreground">
            <Users className="h-8 w-8" />
            <p className="text-sm">Пока нет диалогов</p>
          </div>
        ) : (
          <div className="space-y-0.5 p-2">
            {filteredDialogs.map((d) => {
              const isActive = selected?.id === d.id && selected.type === d.type;
              return (
                <motion.button
                  key={`${d.type}-${d.id}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  onClick={() =>
                    onSelect({ type: d.type, id: d.id, title: d.title, avatarColor: d.avatarColor, otherUserId: d.otherUserId })
                  }
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors",
                    isActive ? "bg-primary/[0.12]" : "hover:bg-white/[0.04]"
                  )}
                >
                  <div className="relative shrink-0">
                    <Avatar className="h-10 w-10">
                      <AvatarFallback style={{ background: d.avatarColor }}>
                        {d.type === "group" ? <Users className="h-4 w-4" /> : getInitials(d.title)}
                      </AvatarFallback>
                    </Avatar>
                    {d.type === "dm" && d.isOnline && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-background bg-emerald-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium">{d.title}</p>
                      {d.lastMessage && (
                        <span className="shrink-0 text-[11px] text-muted-foreground">
                          {shortTime(d.lastMessage.createdAt)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-muted-foreground">
                        {d.lastMessage
                          ? `${d.lastMessage.isMine ? "Вы: " : ""}${d.lastMessage.content ?? "📎 Вложение"}`
                          : "Нет сообщений"}
                      </p>
                      {d.unreadCount > 0 && (
                        <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-blue-500 px-1.5 text-[11px] font-semibold text-white">
                          {d.unreadCount > 99 ? "99+" : d.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
