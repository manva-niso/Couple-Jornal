"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import HTMLFlipBook from "react-pageflip";
import { useEntries } from "@/hooks/useEntries";
import { useSeatStore } from "@/store/useSeatStore";
import { useViewStore } from "@/store/useViewStore";
import { useThemeStore } from "@/store/useThemeStore";
import { toDateKey } from "@/lib/format";
import { playPaperRustle } from "@/lib/sfx";
import type { MockEntry, Seat } from "@/types";
import DiaryCoverPage from "@/components/diary/DiaryCoverPage";
import DiaryIndexPage from "@/components/diary/DiaryIndexPage";
import DiaryPage from "@/components/diary/DiaryPage";

const COVER_PAGE = 0;
const INDEX_PAGE = 1;
const FIRST_ENTRY_PAGE = 2;

function DiaryBookInner({
  bookKey,
  initialPage,
  sortedEntries,
}: {
  bookKey: string;
  initialPage: number;
  sortedEntries: MockEntry[];
}) {
  const setCurrentEntryId = useViewStore((s) => s.setCurrentEntryId);
  const registerCurrentEntryGetter = useViewStore((s) => s.registerCurrentEntryGetter);
  const requestedEntryId = useViewStore((s) => s.requestedEntryId);
  const setRequestedEntryId = useViewStore((s) => s.setRequestedEntryId);
  const setLastViewedEntryId = useThemeStore((s) => s.setLastViewedEntryId);
  const bookRef = useRef<HTMLFlipBook>(null);

  const [currentPageIndex, setCurrentPageIndex] = useState(initialPage);

  const sortedEntriesRef = useRef(sortedEntries);
  useEffect(() => {
    sortedEntriesRef.current = sortedEntries;
  }, [sortedEntries]);

  useEffect(() => {
    const entry = sortedEntries[initialPage - FIRST_ENTRY_PAGE];
    setCurrentEntryId(entry?.id ?? null);
    return () => setCurrentEntryId(null);
  }, [initialPage, sortedEntries, setCurrentEntryId]);

  useEffect(() => {
    registerCurrentEntryGetter(() => {
      const idx = bookRef.current?.pageFlip()?.getCurrentPageIndex();
      if (typeof idx !== "number") return null;
      return sortedEntriesRef.current[idx - FIRST_ENTRY_PAGE]?.id ?? null;
    });
    return () => registerCurrentEntryGetter(() => null);
  }, [registerCurrentEntryGetter]);

  const handledRequestRef = useRef<string | null>(null);

  useEffect(() => {
    if (!requestedEntryId) {
      handledRequestRef.current = null;
      return;
    }
    const idx = sortedEntries.findIndex((e) => e.id === requestedEntryId);
    if (idx < 0) return;

    const targetPage = FIRST_ENTRY_PAGE + idx;
    if (handledRequestRef.current !== requestedEntryId) {
      handledRequestRef.current = requestedEntryId;
      window.requestAnimationFrame(() => {
        const pf = bookRef.current?.pageFlip();
        if (pf) {
          pf.turnToPage(targetPage);
          setCurrentEntryId(requestedEntryId);
          setLastViewedEntryId(requestedEntryId);
        }
      });
    }
    setRequestedEntryId(null);
  }, [
    requestedEntryId,
    sortedEntries,
    setRequestedEntryId,
    setCurrentEntryId,
    setLastViewedEntryId,
  ]);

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
      if (e.key === "ArrowLeft") bookRef.current?.pageFlip()?.flipPrev();
      if (e.key === "ArrowRight") bookRef.current?.pageFlip()?.flipNext();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const goToPage = (page: number) => {
    bookRef.current?.pageFlip()?.flip(page);
  };

  const goToEntry = (id: string) => {
    const idx = sortedEntries.findIndex((e) => e.id === id);
    if (idx >= 0) goToPage(FIRST_ENTRY_PAGE + idx);
  };

  const handleFlip = (e: { data: number }) => {
    playPaperRustle(0.18, 0.035);
    setCurrentPageIndex(e.data);
    const entry = sortedEntries[e.data - FIRST_ENTRY_PAGE];
    const nextId = entry?.id ?? null;
    setCurrentEntryId(nextId);
    if (nextId) setLastViewedEntryId(nextId);
  };

  // Total pages = front cover (1) + index (1) + entries (N) + back cover (1)
  const totalBookPages = sortedEntries.length + 3;
  const isClosedFront = currentPageIndex === COVER_PAGE;
  const isClosedBack =
    totalBookPages % 2 === 0 && currentPageIndex === totalBookPages - 1;

  return (
    <HTMLFlipBook
      key={bookKey}
      ref={bookRef}
      startPage={initialPage}
      onFlip={handleFlip}
      width={440}
      height={580}
      size="stretch"
      minWidth={300}
      maxWidth={560}
      minHeight={420}
      maxHeight={740}
      showCover
      className={`diary-book ${
        isClosedFront
          ? "diary-book-closed-front"
          : isClosedBack
          ? "diary-book-closed-back"
          : ""
      }`}
      showPageCorners={false}
      disableFlipByClick
      useMouseEvents={false}
      flippingTime={650}
      maxShadowOpacity={0.35}
      mobileScrollSupport={false}
    >
      <div key="cover" data-density="hard">
        <DiaryCoverPage variant="front" onOpen={() => goToPage(INDEX_PAGE)} />
      </div>
      <div key="index">
        <DiaryIndexPage
          entries={sortedEntries}
          onSelect={goToEntry}
          onBackToCover={() => goToPage(COVER_PAGE)}
        />
      </div>
      {sortedEntries.map((entry, idx) => (
        <div key={entry.id}>
          <DiaryPage
            entry={entry}
            pageNumber={idx + 1}
            totalPages={sortedEntries.length}
            onBackToIndex={() => goToPage(INDEX_PAGE)}
            onFlipPrev={() => bookRef.current?.pageFlip()?.flipPrev()}
            onFlipNext={() => bookRef.current?.pageFlip()?.flipNext()}
          />
        </div>
      ))}
      <div key="back-cover" data-density="hard">
        <DiaryCoverPage variant="back" onOpen={() => goToPage(COVER_PAGE)} />
      </div>
    </HTMLFlipBook>
  );
}

function DiaryBookForSeat({
  viewedSeat,
  sortedEntries,
}: {
  viewedSeat: Seat;
  sortedEntries: MockEntry[];
}) {
  const requestedEntryId = useViewStore((s) => s.requestedEntryId);
  const entryIdsKey = sortedEntries.map((e) => e.id).join(",");
  const [prevIdsKey, setPrevIdsKey] = useState(entryIdsKey);
  const [targetPage, setTargetPage] = useState(() => {
    if (requestedEntryId) {
      const idx = sortedEntries.findIndex((e) => e.id === requestedEntryId);
      if (idx >= 0) return FIRST_ENTRY_PAGE + idx;
    }
    return COVER_PAGE;
  });

  if (prevIdsKey !== entryIdsKey) {
    let nextPage = INDEX_PAGE;
    if (requestedEntryId) {
      const idx = sortedEntries.findIndex((e) => e.id === requestedEntryId);
      if (idx >= 0) nextPage = FIRST_ENTRY_PAGE + idx;
    }
    setPrevIdsKey(entryIdsKey);
    setTargetPage(nextPage);
  }

  // Remount HTMLFlipBook whenever the list of entry IDs changes (add/delete)
  // because PageFlip reparents child DOM nodes internally and would otherwise
  // cause React insertBefore NotFoundError when inserting or removing pages.
  const bookKey = `${viewedSeat}:${entryIdsKey}`;

  return (
    <DiaryBookInner
      key={bookKey}
      bookKey={bookKey}
      initialPage={targetPage}
      sortedEntries={sortedEntries}
    />
  );
}

export default function DiaryBook() {
  const entries = useEntries((s) => s.entries);
  const loading = useEntries((s) => s.loading);
  const viewedSeat = useSeatStore((s) => s.viewedSeat);

  const sortedEntries = useMemo(
    () =>
      entries
        .filter((entry) => entry.ownerSeat === viewedSeat)
        .sort((a, b) => toDateKey(a.date).localeCompare(toDateKey(b.date))),
    [entries, viewedSeat]
  );

  if (loading && entries.length === 0) {
    return (
      <div className="diary-stage flex items-center justify-center p-5 pt-16 md:p-10 md:pt-16">
        <div className="diary-book flex items-center justify-center">
          <p className="font-serif text-sm italic text-[#f0e6d2]/80 animate-pulse">
            Opening diary…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="diary-stage flex items-center justify-center overflow-x-clip p-4 pt-16 md:p-8 md:pt-16">
      <AnimatePresence mode="wait">
        <motion.div
          key={viewedSeat}
          initial={{ opacity: 0, scale: 0.985 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.985 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="flex w-full justify-center"
        >
          <DiaryBookForSeat
            key={viewedSeat}
            viewedSeat={viewedSeat}
            sortedEntries={sortedEntries}
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
