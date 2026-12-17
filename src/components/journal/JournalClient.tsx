"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "framer-motion";
import { useEntries } from "@/hooks/useEntries";
import { useAccountStore } from "@/store/useAccountStore";
import { useSeatStore } from "@/store/useSeatStore";
import { useThemeStore } from "@/store/useThemeStore";
import { useViewStore } from "@/store/useViewStore";
import ThemeToggle from "@/components/theme/ThemeToggle";
import SeatSwitcher from "@/components/seat/SeatSwitcher";
import ProfileWindow from "@/components/profile/ProfileWindow";
import ScrollCanvas from "@/components/scroll/ScrollCanvas";
import DiaryBook from "@/components/diary/DiaryBook";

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
        setLastViewedEntryId(newId);
        setRequestedEntryId(newId);
      }
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col bg-[#141010]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#1a1414]/85 px-4 py-2.5 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ProfileWindow />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <ThemeToggle />
            <SeatSwitcher />
          </div>

          <div className="flex items-center gap-2">
            {viewedSeat === sessionSeat && (
              <button
                type="button"
                onClick={handleAddEntry}
                disabled={creating}
                className="rounded-full bg-[#6e405a] px-3 py-1 text-xs font-medium text-[#f7e6ed] shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {creating ? "Adding…" : "+ New Entry"}
              </button>
            )}
            <ExportPdfButton />
          </div>
        </div>
      </header>

      <AnimatePresence>
        {error && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="fixed left-1/2 top-16 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-red-800 px-4 py-1.5 text-xs text-white shadow-lg"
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
              transition={{ duration: 0.22 }}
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
              transition={{ duration: 0.22 }}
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
