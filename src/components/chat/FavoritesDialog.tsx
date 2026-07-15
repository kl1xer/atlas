"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { getFavoriteMessages, toggleFavoriteMessage } from "@/app/actions/chat";
import { formatDateTime, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";

interface FavoriteMessage {
  id: string;
  content: string | null;
  createdAt: string | Date;
  sender: { name: string; avatarColor: string };
}

export function FavoritesDialog() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<FavoriteMessage[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    getFavoriteMessages()
      .then((data) => setMessages(data as unknown as FavoriteMessage[]))
      .catch(() => setMessages([]))
      .finally(() => setLoading(false));
  }, [open]);

  async function handleRemove(id: string) {
    await toggleFavoriteMessage(id);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Избранные сообщения">
          <Star className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Избранные сообщения</DialogTitle>
          <DialogDescription>Сообщения, которые вы отметили звёздочкой.</DialogDescription>
        </DialogHeader>

        <div className="max-h-96 space-y-2 overflow-y-auto no-scrollbar">
          {loading ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Загрузка...</p>
          ) : messages.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Пока нет избранных сообщений</p>
          ) : (
            messages.map((m) => (
              <div key={m.id} className="flex items-start gap-3 rounded-lg border border-white/[0.06] p-3">
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback style={{ background: m.sender.avatarColor }} className="text-[10px]">
                    {getInitials(m.sender.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium">{m.sender.name}</span>
                    <span className="text-[11px] text-muted-foreground">{formatDateTime(m.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-muted-foreground">{m.content}</p>
                </div>
                <button
                  onClick={() => handleRemove(m.id)}
                  className="shrink-0 text-amber-400 hover:text-amber-300"
                  aria-label="Убрать из избранного"
                >
                  <Star className="h-4 w-4 fill-current" />
                </button>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
