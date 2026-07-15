"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Reply,
  Forward,
  Pencil,
  Trash2,
  Copy,
  Pin,
  Star,
  MoreHorizontal,
  FileText,
  Check,
  CheckCheck,
  Download,
} from "lucide-react";
import { toast } from "sonner";
import { editMessage, deleteMessage, togglePinMessage, toggleFavoriteMessage } from "@/app/actions/chat";
import { formatDateTime, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { SelectedThread, ThreadMessage } from "@/components/chat/types";

function isImage(type: string | null) {
  return !!type && type.startsWith("image/");
}

export function MessageBubble({
  message,
  thread,
  onChanged,
  onReply,
  onForward,
}: {
  message: ThreadMessage;
  thread: SelectedThread;
  onChanged: () => void;
  onReply: (message: ThreadMessage) => void;
  onForward: (message: ThreadMessage) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(message.content ?? "");

  async function handleEditSave() {
    const result = await editMessage(message.id, draft);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    setEditing(false);
    onChanged();
  }

  async function handleDelete() {
    const result = await deleteMessage(message.id);
    if (!result.success) toast.error(result.error);
    onChanged();
  }

  async function handlePin() {
    await togglePinMessage(message.id, thread.type === "group" ? { groupId: thread.id } : { conversationId: thread.id });
    onChanged();
  }

  async function handleFavorite() {
    await toggleFavoriteMessage(message.id);
    onChanged();
  }

  async function handleCopy() {
    if (message.content) {
      await navigator.clipboard.writeText(message.content);
      toast.success("Скопировано");
    }
  }

  if (message.isDeleted) {
    return (
      <div className={cn("flex", message.isMine ? "justify-end" : "justify-start")}>
        <div className="max-w-[70%] rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-2 text-sm italic text-muted-foreground">
          Сообщение удалено
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("group flex", message.isMine ? "justify-end" : "justify-start")}
    >
      <div className={cn("flex max-w-[75%] items-end gap-2", message.isMine ? "flex-row-reverse" : "flex-row")}>
        <div
          className={cn(
            "relative rounded-2xl px-4 py-2.5 text-sm",
            message.isMine ? "bg-gradient-to-br from-blue-600 to-violet-600 text-white" : "bg-white/[0.06]"
          )}
        >
          {!message.isMine && thread.type === "group" && (
            <p className="mb-0.5 text-xs font-medium opacity-80">{message.sender.name}</p>
          )}

          {message.replyTo && (
            <div
              className={cn(
                "mb-1.5 rounded-lg border-l-2 px-2 py-1 text-xs opacity-80",
                message.isMine ? "border-white/40 bg-white/10" : "border-primary/50 bg-white/[0.04]"
              )}
            >
              <p className="font-medium">{message.replyTo.sender.name}</p>
              <p className="truncate">{message.replyTo.content ?? "📎 Вложение"}</p>
            </div>
          )}

          {editing ? (
            <div className="flex items-center gap-2">
              <Input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                className="h-8 bg-black/20 text-sm text-white"
                autoFocus
                onKeyDown={(e) => e.key === "Enter" && handleEditSave()}
              />
              <Button size="sm" variant="secondary" onClick={handleEditSave}>
                <Check className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <>
              {message.content && <p className="whitespace-pre-wrap break-words">{message.content}</p>}

              {message.attachmentUrl && (
                <a
                  href={message.attachmentUrl}
                  download={message.attachmentName ?? undefined}
                  className={cn("mt-2 block overflow-hidden rounded-lg", message.content && "mt-2")}
                >
                  {isImage(message.attachmentType) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={message.attachmentUrl} alt={message.attachmentName ?? "attachment"} className="max-h-64 rounded-lg object-cover" />
                  ) : (
                    <div className="flex items-center gap-2 rounded-lg bg-black/20 px-3 py-2">
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate text-xs">{message.attachmentName}</span>
                      <Download className="h-3.5 w-3.5 shrink-0 opacity-70" />
                    </div>
                  )}
                </a>
              )}
            </>
          )}

          <div className={cn("mt-1 flex items-center gap-1 text-[10px] opacity-70", message.isMine ? "justify-end" : "justify-start")}>
            {message.isEdited && <span>изменено ·</span>}
            <span>{formatDateTime(message.createdAt)}</span>
            {message.isMine && (message.readByOthers ? <CheckCheck className="h-3 w-3" /> : <Check className="h-3 w-3" />)}
            {message.isFavorite && <Star className="h-3 w-3 fill-current" />}
            {message.isPinned && <Pin className="h-3 w-3" />}
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="shrink-0 rounded-full p-1.5 text-muted-foreground opacity-0 transition-opacity hover:bg-white/[0.06] group-hover:opacity-100">
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align={message.isMine ? "end" : "start"}>
            <DropdownMenuItem onClick={() => onReply(message)}>
              <Reply className="h-4 w-4 mr-2" /> Ответить
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onForward(message)}>
              <Forward className="h-4 w-4 mr-2" /> Переслать
            </DropdownMenuItem>
            {message.content && (
              <DropdownMenuItem onClick={handleCopy}>
                <Copy className="h-4 w-4 mr-2" /> Копировать
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={handlePin}>
              <Pin className="h-4 w-4 mr-2" /> {message.isPinned ? "Открепить" : "Закрепить"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleFavorite}>
              <Star className="h-4 w-4 mr-2" /> {message.isFavorite ? "Убрать из избранного" : "В избранное"}
            </DropdownMenuItem>
            {message.isMine && message.content && (
              <DropdownMenuItem onClick={() => setEditing(true)}>
                <Pencil className="h-4 w-4 mr-2" /> Редактировать
              </DropdownMenuItem>
            )}
            {message.isMine && (
              <DropdownMenuItem onClick={handleDelete} className="text-red-400 focus:text-red-400">
                <Trash2 className="h-4 w-4 mr-2" /> Удалить
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </motion.div>
  );
}
