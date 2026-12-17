"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useToastStore } from "@/store/useToastStore";
import { CloseIcon } from "@/components/ui/Icons";

export default function ToastStack() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[70] flex max-w-xs flex-col gap-2"
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs shadow-xl backdrop-blur-md ${
              t.tone === "error"
                ? "border-red-300/30 bg-[#4a1a1a]/95 text-[#fde8e8]"
                : t.tone === "success"
                ? "border-[#e3c06e]/35 bg-[#2a1c12]/95 text-[#f6e4ba]"
                : "border-white/15 bg-[#241914]/95 text-[#f3e6d0]"
            }`}
          >
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="opacity-65 transition-opacity hover:opacity-100"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
