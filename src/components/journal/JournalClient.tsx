"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { useEntries } from "@/hooks/useEntries";
import { useAccountStore } from "@/store/useAccountStore";
import { useSeatStore } from "@/store/useSeatStore";
import { useThemeStore } from "@/store/useThemeStore";
import { useViewStore } from "@/store/useViewStore";
import { playPaperRustle } from "@/lib/sfx";
import ThemeToggle from "@/components/theme/ThemeToggle";
import SeatSwitcher from "@/components/seat/SeatSwitcher";
import ProfileWindow from "@/components/profile/ProfileWindow";
import ScrollCanvas from "@/components/scroll/ScrollCanvas";
import DiaryBook from "@/components/diary/DiaryBook";
import { PlusIcon } from "@/components/ui/Icons";

// @react-pdf/renderer isn't SSR-safe — loading it eagerly could throw during
// Next's server render pass and take the whole page down with it. ssr:false
// guarantees it only ever loads and runs in the browser.
const ExportPdfButton = dynamic(() => import("@/components/entries/ExportPdfButton"), {
  ssr: false,
});

export default function JournalClient() {
  const themeMode = useThemeStore((s) => s.themeMode);
  const setLastViewedEntryId = useThemeStore((s) => s.setLastViewedEntryId);
  const fetchEntries = useEntries((s) => s.fetchEntries);
  const addEntry = useEntries((s) => s.addEntry);
  const error = useEntries((s) => s.error);
  const clearError = useEntries((s) => s.clearError);
  const fetchAccount = useAccountStore((s) => s.fetchAccount);
  const accountLoaded = useAccountStore((s) => s.loaded);
  const sessionSeat = useSeatStore((s) => s.sessionSeat);
  const viewedSeat = useSeatStore((s) => s.viewedSeat);
  const setRequestedEntryId = useViewStore((s) => s.setRequestedEntryId);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchEntries();
    if (!accountLoaded) fetchAccount();
  }, [fetchEntries, fetchAccount, accountLoaded]);

  const handleAddEntry = async () => {
    if (creating || viewedSeat !== sessionSeat) return;
    setCreating(true);
    try {
      const newId = await addEntry({ date: new Date().toISOString().slice(0, 10), tag: null });
      if (newId) {
        playPaperRustle(0.2, 0.03);
        setLastViewedEntryId(newId);
        setRequestedEntryId(newId);
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col bg-[#140c07]">
      {/* Minimalist floating desk anchors — no full-width SaaS header bar */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 px-4 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto">
            <ProfileWindow />
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-full bg-[#1a110b]/55 p-1 ring-1 ring-white/10 backdrop-blur-md">
            <ThemeToggle />
            <SeatSwitcher />
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {viewedSeat === sessionSeat && (
              <button
                type="button"
                onClick={handleAddEntry}
                disabled={creating}
                className="inline-flex items-center gap-1 rounded-full bg-[#6e405a]/90 px-3 py-1 text-xs font-medium text-[#f7e6ed] ring-1 ring-white/15 backdrop-blur-md transition-opacity hover:opacity-95 disabled:opacity-50"
              >
                <PlusIcon className="h-3 w-3" />
                <span>{creating ? "Adding…" : "New Entry"}</span>
              </button>
            )}
            <ExportPdfButton />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed left-1/2 top-16 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-red-800/95 px-4 py-1.5 text-xs text-white shadow-lg backdrop-blur-md"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={clearError}
              className="underline underline-offset-2 hover:opacity-80"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-1 flex-col">
        <AnimatePresence mode="wait">
          {themeMode === "SCROLL" ? (
            <motion.div
              key="scroll"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="flex flex-1 flex-col"
            >
              <ScrollCanvas />
            </motion.div>
          ) : (
            <motion.div
              key="diary"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              className="flex flex-1 flex-col"
            >
              <DiaryBook />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
