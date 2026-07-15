"use client";

import { useEffect, useState } from "react";
import { Forward } from "lucide-react";
import { toast } from "sonner";
import { listDialogs, forwardMessage } from "@/app/actions/chat";
import { getInitials } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import type { Dialog as DialogItem, ThreadMessage } from "@/components/chat/types";

export function ForwardDialog({
  message,
  open,
  onOpenChange,
}: {
  message: ThreadMessage | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [dialogs, setDialogs] = useState<DialogItem[]>([]);

  useEffect(() => {
    if (open) listDialogs().then((data) => setDialogs(data as DialogItem[]));
  }, [open]);

  async function handleForward(target: DialogItem) {
    if (!message) return;
    const result = await forwardMessage(
      message.id,
      target.type === "group" ? { groupId: target.id } : { conversationId: target.id }
    );
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success(`Переслано в «${target.title}»`);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Forward className="h-4 w-4" /> Переслать сообщение
          </DialogTitle>
          <DialogDescription>Выберите диалог или группу</DialogDescription>
        </DialogHeader>
        <div className="max-h-80 space-y-1 overflow-y-auto no-scrollbar">
          {dialogs.map((d) => (
            <button
              key={`${d.type}-${d.id}`}
              onClick={() => handleForward(d)}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-white/[0.04]"
            >
              <Avatar className="h-8 w-8">
                <AvatarFallback style={{ background: d.avatarColor }} className="text-xs">
                  {getInitials(d.title)}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm">{d.title}</span>
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
