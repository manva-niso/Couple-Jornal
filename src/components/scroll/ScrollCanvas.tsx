"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSeatStore } from "@/store/useSeatStore";
import { useEntries } from "@/hooks/useEntries";
import { useViewStore } from "@/store/useViewStore";
import { useFilterStore } from "@/store/useFilterStore";
import { useThemeStore } from "@/store/useThemeStore";
import { toDateKey } from "@/lib/format";
import { playPaperRustle } from "@/lib/sfx";
import EntryCard from "@/components/entries/EntryCard";
import ScrollStick from "@/components/scroll/ScrollStick";
import ScrollRoller from "@/components/scroll/ScrollRoller";

const entryVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    y: dir >= 0 ? 18 : -18,
  }),
  center: {
    opacity: 1,
    y: 0,
  },
  exit: (dir: number) => ({
    opacity: 0,
    y: dir >= 0 ? -18 : 18,
  }),
};

export default function ScrollCanvas() {
  const entries = useEntries((s) => s.entries);
  const loading = useEntries((s) => s.loading);
  const viewedSeat = useSeatStore((s) => s.viewedSeat);
  const setCurrentEntryId = useViewStore((s) => s.setCurrentEntryId);
  const registerCurrentEntryGetter = useViewStore((s) => s.registerCurrentEntryGetter);
  const requestedEntryId = useViewStore((s) => s.requestedEntryId);
  const setRequestedEntryId = useViewStore((s) => s.setRequestedEntryId);
  const query = useFilterStore((s) => s.query);
  const setQuery = useFilterStore((s) => s.setQuery);
  const lastViewedEntryId = useThemeStore((s) => s.lastViewedEntryId);
  const setLastViewedEntryId = useThemeStore((s) => s.setLastViewedEntryId);

  const seatEntries = useMemo(
    () =>
      entries
        .filter((entry) => entry.ownerSeat === viewedSeat)
        .sort((a, b) => toDateKey(a.date).localeCompare(toDateKey(b.date))),
    [entries, viewedSeat]
  );

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return seatEntries;
    return seatEntries.filter(
      (e) =>
        (e.tag && e.tag.toLowerCase().includes(q)) ||
        e.tags?.some((t) => t.toLowerCase().includes(q))
    );
  }, [seatEntries, query]);

  const [selectedId, setSelectedId] = useState<string | null>(lastViewedEntryId);
  const [direction, setDirection] = useState(1);

  const activeSelectionId = requestedEntryId ?? selectedId;

  useEffect(() => {
    if (!requestedEntryId) return;
    if (seatEntries.some((e) => e.id === requestedEntryId)) {
      const timer = window.setTimeout(() => {
        setQuery("");
        setSelectedId(requestedEntryId);
        setRequestedEntryId(null);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, [requestedEntryId, seatEntries, setRequestedEntryId, setQuery]);

  const activeIndex = useMemo(() => {
    if (filteredEntries.length === 0) return -1;
    if (activeSelectionId) {
      const idx = filteredEntries.findIndex((e) => e.id === activeSelectionId);
      if (idx >= 0) return idx;
    }
    return 0;
  }, [filteredEntries, activeSelectionId]);

  const activeEntry = activeIndex >= 0 ? filteredEntries[activeIndex] : null;

  useEffect(() => {
    const id = activeEntry?.id ?? null;
    setCurrentEntryId(id);
    if (id) setLastViewedEntryId(id);
    return () => setCurrentEntryId(null);
  }, [activeEntry?.id, setCurrentEntryId, setLastViewedEntryId]);

  const activeEntryIdRef = useRef<string | null>(null);
  useEffect(() => {
    activeEntryIdRef.current = activeEntry?.id ?? null;
  }, [activeEntry?.id]);

  useEffect(() => {
    registerCurrentEntryGetter(() => activeEntryIdRef.current);
    return () => registerCurrentEntryGetter(() => null);
  }, [registerCurrentEntryGetter]);

  const goToPrev = useCallback(() => {
    if (activeIndex <= 0) return;
    playPaperRustle(0.18, 0.03);
    setDirection(-1);
    setSelectedId(filteredEntries[activeIndex - 1]?.id ?? null);
  }, [activeIndex, filteredEntries]);

  const goToNext = useCallback(() => {
    if (activeIndex < 0 || activeIndex >= filteredEntries.length - 1) return;
    playPaperRustle(0.18, 0.03);
    setDirection(1);
    setSelectedId(filteredEntries[activeIndex + 1]?.id ?? null);
  }, [activeIndex, filteredEntries]);

  const handleSelectFromIndex = (id: string) => {
    const targetIdx = filteredEntries.findIndex((e) => e.id === id);
    if (targetIdx >= 0 && activeIndex >= 0) {
      setDirection(targetIdx >= activeIndex ? 1 : -1);
    }
    playPaperRustle(0.2, 0.03);
    setSelectedId(id);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") goToPrev();
      if (e.key === "ArrowRight") goToNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goToPrev, goToNext]);

  const hasPrev = activeIndex > 0;
  const hasNext = activeIndex >= 0 && activeIndex < filteredEntries.length - 1;

  return (
    <div className="scroll-stage">
      <motion.div
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="parchment-scroll"
      >
        {/* Top wooden roller with lathe-turned walnut finials & parchment roll */}
        <ScrollStick
          allEntries={seatEntries}
          entries={filteredEntries}
          activeId={activeEntry?.id ?? null}
          onSelect={handleSelectFromIndex}
        />

        {/* Expanding parchment body — bottom roller descends smoothly in lockstep */}
        <motion.div
          layout
          initial={{ height: 0, opacity: 0.75 }}
          animate={{ height: "auto", opacity: 1 }}
          transition={{
            height: { duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] },
            opacity: { duration: 0.5, delay: 0.12 },
            layout: { type: "spring", stiffness: 210, damping: 28 },
          }}
          className="w-full overflow-hidden"
        >
          <div className="scroll-parchment-body">
            <div className="scroll-single-entry relative z-10">
              {query.trim() && (
                <div className="mb-3 flex items-center justify-center gap-2 text-xs text-[#6e405a]">
                  <span>Filtered by &ldquo;{query.trim()}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="underline underline-offset-2 hover:text-[#3d2f1f]"
                  >
                    Clear
                  </button>
                </div>
              )}

              {loading && entries.length === 0 ? (
                <div className="space-y-4 py-8 animate-pulse">
                  <div className="mx-auto h-6 w-40 rounded bg-[#3d2f1f]/10" />
                  <div className="h-4 w-full rounded bg-[#3d2f1f]/10" />
                  <div className="h-4 w-5/6 rounded bg-[#3d2f1f]/10" />
                  <div className="h-4 w-2/3 rounded bg-[#3d2f1f]/10" />
                </div>
              ) : activeEntry ? (
                <>
                  <AnimatePresence mode="wait" custom={direction}>
                    <motion.div
                      key={activeEntry.id}
                      custom={direction}
                      variants={entryVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={{ duration: 0.2, ease: "easeOut" }}
                    >
                      <EntryCard entry={activeEntry} variant="scroll" />
                    </motion.div>
                  </AnimatePresence>

                  <div className="scroll-entry-nav mt-4">
                    <button type="button" onClick={goToPrev} disabled={!hasPrev}>
                      ← Earlier
                    </button>
                    <span className="text-xs font-serif text-[#4f2a13]">
                      {activeIndex + 1} of {filteredEntries.length}
                    </span>
                    <button type="button" onClick={goToNext} disabled={!hasNext}>
                      Later →
                    </button>
                  </div>
                </>
              ) : (
                <p className="py-12 text-center font-serif text-sm text-[#806250]">
                  {seatEntries.length > 0 && query.trim()
                    ? "No entries match this tag filter."
                    : "No entries yet. Use + New Entry above to begin your scroll."}
                </p>
              )}
            </div>
          </div>
        </motion.div>

        {/* Bottom wooden roller traveling smoothly with the unrolling parchment */}
        <motion.div
          layout
          transition={{ layout: { type: "spring", stiffness: 210, damping: 28 } }}
          className="w-full"
        >
          <ScrollRoller position="bottom" />
        </motion.div>
      </motion.div>
    </div>
  );
}
