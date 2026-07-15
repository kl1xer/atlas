"use client";

import { useRef, useState } from "react";
import { Send, Paperclip, Smile, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { sendMessage, setTyping } from "@/app/actions/chat";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { SelectedThread, ThreadMessage } from "@/components/chat/types";

const EMOJIS = ["😀", "😂", "😍", "👍", "🙏", "🔥", "🎉", "😢", "😮", "🤝", "✅", "❌", "💰", "🚀", "👀", "❤️"];
const MAX_ATTACHMENT_SIZE = 8 * 1024 * 1024;

export function Composer({
  thread,
  replyingTo,
  onCancelReply,
  onSent,
}: {
  thread: SelectedThread;
  replyingTo: ThreadMessage | null;
  onCancelReply: () => void;
  onSent: () => void;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingThrottle = useRef(0);

  const target = thread.type === "group" ? { groupId: thread.id } : { conversationId: thread.id };

  function handleTyping() {
    const now = Date.now();
    if (now - typingThrottle.current > 2000) {
      typingThrottle.current = now;
      setTyping(target).catch(() => {});
    }
  }

  async function handleSend() {
    if (!text.trim()) return;
    setSending(true);
    const result = await sendMessage({
      ...target,
      content: text,
      replyToId: replyingTo?.id,
    });
    setSending(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    setText("");
    onCancelReply();
    onSent();
  }

  async function handleFile(file: File) {
    if (file.size > MAX_ATTACHMENT_SIZE) {
      toast.error("Файл слишком большой (максимум 8MB)");
      return;
    }
    setSending(true);
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const result = await sendMessage({
      ...target,
      attachmentUrl: dataUrl,
      attachmentName: file.name,
      attachmentType: file.type || "application/octet-stream",
      attachmentSize: file.size,
      replyToId: replyingTo?.id,
    });
    setSending(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    onCancelReply();
    onSent();
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="border-t border-white/[0.06] p-3">
      {replyingTo && (
        <div className="mb-2 flex items-center justify-between rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2">
          <div className="min-w-0">
            <p className="text-xs font-medium text-blue-400">Ответ для {replyingTo.sender.name}</p>
            <p className="truncate text-xs text-muted-foreground">{replyingTo.content ?? "📎 Вложение"}</p>
          </div>
          <button onClick={onCancelReply} className="shrink-0 text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="shrink-0" aria-label="Эмодзи">
              <Smile className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <div className="grid grid-cols-8 gap-1 text-lg">
              {EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => setText((t) => t + emoji)}
                  className="rounded-md p-1 transition-colors hover:bg-white/[0.06]"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        <Button
          variant="ghost"
          size="icon"
          className="shrink-0"
          onClick={() => fileInputRef.current?.click()}
          aria-label="Прикрепить файл"
        >
          <Paperclip className="h-4 w-4" />
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
        />

        <Textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            handleTyping();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Напишите сообщение..."
          className="min-h-[42px] flex-1 resize-none py-2.5"
          rows={1}
        />

        <Button variant="gradient" size="icon" className="shrink-0" onClick={handleSend} disabled={sending || !text.trim()}>
          {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  );
}
