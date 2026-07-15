"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Users, Pin } from "lucide-react";
import { getThread, getTypingUsers } from "@/app/actions/chat";
import { getInitials } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageBubble } from "@/components/chat/MessageBubble";
import { Composer } from "@/components/chat/Composer";
import { GroupInfoDialog } from "@/components/chat/GroupInfoDialog";
import { ForwardDialog } from "@/components/chat/ForwardDialog";
import type { SelectedThread, ThreadMessage } from "@/components/chat/types";

export function ThreadView({
  thread,
  currentUserId,
  onSent,
  onBack,
}: {
  thread: SelectedThread;
  currentUserId: string;
  onSent: () => void;
  onBack?: () => void;
}) {
  const [messages, setMessages] = useState<ThreadMessage[] | null>(null);
  const [pinned, setPinned] = useState<{ id: string; content: string | null; senderName: string } | null>(null);
  const [typingNames, setTypingNames] = useState<string[]>([]);
  const [replyingTo, setReplyingTo] = useState<ThreadMessage | null>(null);
  const [forwardTarget, setForwardTarget] = useState<ThreadMessage | null>(null);
  const [groupTitle, setGroupTitle] = useState(thread.title);
  const scrollRef = useRef<HTMLDivElement>(null);
  const target = thread.type === "group" ? { groupId: thread.id } : { conversationId: thread.id };

  const refresh = useCallback(async () => {
    try {
      const data = await getThread(target);
      setMessages(data.messages as unknown as ThreadMessage[]);
      setPinned(data.pinned);
    } catch {
      setMessages([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thread.id, thread.type]);

  useEffect(() => {
    refresh();
    const interval = setInterval(refresh, 3000);
    return () => clearInterval(interval);
  }, [refresh]);

  useEffect(() => {
    const interval = setInterval(() => {
      getTypingUsers(target)
        .then(setTypingNames)
        .catch(() => {});
    }, 2000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [thread.id, thread.type]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages?.length]);

  function handleSent() {
    refresh();
    onSent();
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-white/[0.06] p-4">
        <div className="flex min-w-0 items-center gap-3">
          {onBack && (
            <button onClick={onBack} className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <Avatar className="h-9 w-9">
            <AvatarFallback style={{ background: thread.avatarColor }}>
              {thread.type === "group" ? <Users className="h-4 w-4" /> : getInitials(thread.title)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{groupTitle}</p>
            <p className="truncate text-xs text-muted-foreground">
              {typingNames.length > 0 ? (
                <span className="text-blue-400">{typingNames.join(", ")} печатает...</span>
              ) : thread.type === "dm" ? (
                "В сети"
              ) : (
                "Групповой чат"
              )}
            </p>
          </div>
        </div>
        {thread.type === "group" && (
          <GroupInfoDialog groupId={thread.id} groupName={groupTitle} onUpdated={() => setGroupTitle((t) => t)} />
        )}
      </div>

      {pinned && (
        <div className="flex items-center gap-2 border-b border-white/[0.06] bg-primary/[0.05] px-4 py-2 text-xs">
          <Pin className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="font-medium">{pinned.senderName}:</span>
          <span className="truncate text-muted-foreground">{pinned.content}</span>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4 no-scrollbar">
        {messages === null ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-2/3 rounded-2xl" />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            Пока нет сообщений — напишите первым
          </div>
        ) : (
          messages.map((m) => (
            <MessageBubble
              key={m.id}
              message={m}
              thread={thread}
              onChanged={refresh}
              onReply={setReplyingTo}
              onForward={setForwardTarget}
            />
          ))
        )}
      </div>

      <Composer thread={thread} replyingTo={replyingTo} onCancelReply={() => setReplyingTo(null)} onSent={handleSent} />

      <ForwardDialog message={forwardTarget} open={!!forwardTarget} onOpenChange={(o) => !o && setForwardTarget(null)} />
    </div>
  );
}
