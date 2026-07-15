"use client";

import { motion } from "framer-motion";
import { Radar } from "lucide-react";

export default function RootLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-4"
      >
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 2, ease: "linear" }}
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 shadow-lg shadow-blue-500/30"
        >
          <Radar className="h-7 w-7 text-white" />
        </motion.div>
        <p className="font-display text-sm text-muted-foreground">Atlas Traffic загружается...</p>
      </motion.div>
    </div>
  );
}
