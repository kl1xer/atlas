"use client";

import { motion } from "framer-motion";
import { Download, History as HistoryIcon } from "lucide-react";
import { formatCurrency, formatDateTime, formatNumber } from "@/lib/utils";
import { exportHistoryToCsv } from "@/lib/export";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";

interface HistoryEntry {
  id: string;
  createdAt: Date | string;
  quantity: number;
  revenue: number;
}

export function HistoryTable({ entries, projectName }: { entries: HistoryEntry[]; projectName: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle className="flex items-center gap-2">
          <HistoryIcon className="h-4 w-4 text-muted-foreground" />
          История добавления лидов
        </CardTitle>
        {entries.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              exportHistoryToCsv(entries.map((e) => ({ ...e, projectName })))
            }
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {entries.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Записей пока нет. Добавьте первые лиды, чтобы увидеть историю.
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Дата</TableHead>
                <TableHead>Добавлено лидов</TableHead>
                <TableHead className="text-right">Полученная прибыль</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.map((entry, i) => (
                <motion.tr
                  key={entry.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: Math.min(i, 10) * 0.03 }}
                  className="border-b border-white/[0.06] last:border-0 hover:bg-white/[0.02]"
                >
                  <TableCell className="text-muted-foreground">{formatDateTime(entry.createdAt)}</TableCell>
                  <TableCell className="font-mono">{formatNumber(entry.quantity)}</TableCell>
                  <TableCell className="text-right font-mono text-emerald-400">
                    +{formatCurrency(entry.revenue)}
                  </TableCell>
                </motion.tr>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
