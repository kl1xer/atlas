"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Sparkles, Search, TrendingUp, LineChart, Users, FileText, Send, Loader2, Bot } from "lucide-react";
import { toast } from "sonner";
import { runAiAnalysis, type AiReportKind } from "@/app/actions/ai";
import { cn } from "@/lib/utils";
import { Header } from "@/components/dashboard/Header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const PRESETS: { kind: AiReportKind; label: string; icon: React.ElementType }[] = [
  { kind: "PROJECT_ANALYSIS", label: "Анализ проектов", icon: LineChart },
  { kind: "FIND_ISSUES", label: "Найти ошибки", icon: Search },
  { kind: "SCALING_ADVICE", label: "Советы по масштабированию", icon: TrendingUp },
  { kind: "PROFIT_FORECAST", label: "Прогноз прибыли", icon: Sparkles },
  { kind: "EMPLOYEE_PERFORMANCE", label: "Эффективность команды", icon: Users },
  { kind: "SHORT_REPORT", label: "Краткий отчёт", icon: FileText },
];

interface ChatEntry {
  role: "user" | "assistant";
  text: string;
}

export function AiClient() {
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);

  async function runPreset(kind: AiReportKind, label: string) {
    setLoading(true);
    setEntries((prev) => [...prev, { role: "user", text: label }]);
    const result = await runAiAnalysis(kind);
    setLoading(false);

    if (!result.success) {
      toast.error(result.error);
      setEntries((prev) => [...prev, { role: "assistant", text: `⚠️ ${result.error}` }]);
      return;
    }
    setEntries((prev) => [...prev, { role: "assistant", text: result.text }]);
  }

  async function handleCustomAsk() {
    if (!question.trim()) return;
    const q = question;
    setQuestion("");
    setLoading(true);
    setEntries((prev) => [...prev, { role: "user", text: q }]);
    const result = await runAiAnalysis("CUSTOM", q);
    setLoading(false);

    if (!result.success) {
      toast.error(result.error);
      setEntries((prev) => [...prev, { role: "assistant", text: `⚠️ ${result.error}` }]);
      return;
    }
    setEntries((prev) => [...prev, { role: "assistant", text: result.text }]);
  }

  return (
    <div className="min-h-screen">
      <Header />
      <main className="container max-w-3xl space-y-6 py-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-violet-500 shadow-lg shadow-blue-500/30">
            <Bot className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold">AI Ассистент</h1>
            <p className="text-sm text-muted-foreground">Анализ проектов, прогнозы и отчёты на основе реальных данных</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {PRESETS.map((p) => (
            <Button
              key={p.kind}
              variant="outline"
              className="h-auto flex-col gap-1.5 py-3"
              onClick={() => runPreset(p.kind, p.label)}
              disabled={loading}
            >
              <p.icon className="h-4 w-4" />
              <span className="text-xs">{p.label}</span>
            </Button>
          ))}
        </div>

        <Card className="min-h-[300px]">
          <CardContent className="space-y-4 p-5">
            {entries.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 py-16 text-center text-muted-foreground">
                <Sparkles className="h-8 w-8" />
                <p className="text-sm">Выберите готовый отчёт выше или задайте свой вопрос ниже</p>
              </div>
            ) : (
              entries.map((entry, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn("flex", entry.role === "user" ? "justify-end" : "justify-start")}
                >
                  <div
                    className={cn(
                      "max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm",
                      entry.role === "user" ? "bg-gradient-to-br from-blue-600 to-violet-600 text-white" : "bg-white/[0.05]"
                    )}
                  >
                    {entry.text}
                  </div>
                </motion.div>
              ))
            )}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Анализирую данные...
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCustomAsk()}
            placeholder="Задайте свой вопрос об агентстве..."
          />
          <Button variant="gradient" onClick={handleCustomAsk} disabled={loading || !question.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
