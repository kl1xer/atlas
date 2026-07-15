"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";
import { MessageSquare } from "lucide-react";
import { listDialogs, searchMessages } from "@/app/actions/chat";
import { Header } from "@/components/dashboard/Header";
import { DialogSidebar } from "@/components/chat/DialogSidebar";
import { ThreadView } from "@/components/chat/ThreadView";
import type { Dialog, SelectedThread, MessageSearchResult } from "@/components/chat/types";

export function ChatClient() {
  const { data: session } = useSession();
  const currentUserId = (session?.user as { id?: string })?.id ?? "";

  const [dialogs, setDialogs] = useState<Dialog[] | null>(null);
  const [selected, setSelected] = useState<SelectedThread | null>(null);
  const [messageResults, setMessageResults] = useState<MessageSearchResult[] | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refreshDialogs = useCallback(async () => {
    try {
      const data = await listDialogs();
      setDialogs(data as Dialog[]);
    } catch {
      // ignore — e.g. session just expired/blocked; BlockedGuard handles sign-out
    }
  }, []);

  useEffect(() => {
    refreshDialogs();
    pollRef.current = setInterval(refreshDialogs, 5000);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [refreshDialogs]);

  async function handleMessageSearch(query: string) {
    if (!query.trim()) {
      setMessageResults(null);
      return;
    }
    try {
      const results = await searchMessages(query);
      setMessageResults(results as MessageSearchResult[]);
    } catch {
      setMessageResults([]);
    }
  }

  function openThreadFromSearch(result: MessageSearchResult) {
    setMessageResults(null);
    if (result.threadType === "group") {
      setSelected({ type: "group", id: result.threadId, title: result.threadTitle, avatarColor: "#8B5CF6" });
    } else {
      setSelected({ type: "dm", id: result.threadId, title: result.threadTitle, avatarColor: "#4F7CFF" });
    }
  }

  return (
    <div className="flex h-screen flex-col">
      <Header />
      <div className="container flex-1 overflow-hidden py-6">
        <div className="grid h-full grid-cols-1 gap-4 md:grid-cols-[320px_1fr]">
          <DialogSidebar
            dialogs={dialogs}
            selected={selected}
            onSelect={setSelected}
            onDialogsChanged={refreshDialogs}
            onMessageSearch={handleMessageSearch}
            messageResults={messageResults}
            onOpenSearchResult={openThreadFromSearch}
          />

          <div className="hidden h-full min-h-0 rounded-2xl border border-white/[0.08] bg-white/[0.02] md:flex">
            {selected ? (
              <ThreadView
                key={`${selected.type}-${selected.id}`}
                thread={selected}
                currentUserId={currentUserId}
                onSent={refreshDialogs}
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
                <MessageSquare className="h-10 w-10" />
                <p className="text-sm">Выберите диалог или начните новый</p>
              </div>
            )}
          </div>

          {selected && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="fixed inset-0 z-40 flex flex-col bg-background md:hidden"
            >
              <ThreadView
                key={`mobile-${selected.type}-${selected.id}`}
                thread={selected}
                currentUserId={currentUserId}
                onSent={refreshDialogs}
                onBack={() => setSelected(null)}
              />
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
