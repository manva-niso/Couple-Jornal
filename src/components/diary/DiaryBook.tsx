"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import HTMLFlipBook from "react-pageflip";
import { useEntries } from "@/hooks/useEntries";
import { useSeatStore } from "@/store/useSeatStore";
import { useViewStore } from "@/store/useViewStore";
import { useThemeStore } from "@/store/useThemeStore";
import { toDateKey } from "@/lib/format";
import type { MockEntry, Seat } from "@/types";
import DiaryCoverPage from "@/components/diary/DiaryCoverPage";
import DiaryIndexPage from "@/components/diary/DiaryIndexPage";
import DiaryPage from "@/components/diary/DiaryPage";

const COVER_PAGE = 0;
const INDEX_PAGE = 1;
const FIRST_ENTRY_PAGE = 2;

function DiaryBookInner({
  viewedSeat,
  sortedEntries,
}: {
  viewedSeat: Seat;
  sortedEntries: MockEntry[];
}) {
  const setCurrentEntryId = useViewStore((s) => s.setCurrentEntryId);
  const registerCurrentEntryGetter = useViewStore((s) => s.registerCurrentEntryGetter);
  const requestedEntryId = useViewStore((s) => s.requestedEntryId);
  const setRequestedEntryId = useViewStore((s) => s.setRequestedEntryId);
  const setLastViewedEntryId = useThemeStore((s) => s.setLastViewedEntryId);
  const bookRef = useRef<HTMLFlipBook>(null);

  const [currentPageIndex, setCurrentPageIndex] = useState(COVER_PAGE);

  const sortedEntriesRef = useRef(sortedEntries);
  useEffect(() => {
    sortedEntriesRef.current = sortedEntries;
  }, [sortedEntries]);

  useEffect(() => {
    return () => setCurrentEntryId(null);
  }, [setCurrentEntryId]);

  useEffect(() => {
    registerCurrentEntryGetter(() => {
      const idx = bookRef.current?.pageFlip()?.getCurrentPageIndex();
      if (typeof idx !== "number") return null;
      return sortedEntriesRef.current[idx - FIRST_ENTRY_PAGE]?.id ?? null;
    });
    return () => registerCurrentEntryGetter(() => null);
  }, [registerCurrentEntryGetter]);

  // Flip straight to a newly created entry requested from the desk toolbar.
  useEffect(() => {
    if (!requestedEntryId) return;
    const idx = sortedEntries.findIndex((e) => e.id === requestedEntryId);
    if (idx < 0) return;
    const timer = window.setTimeout(() => {
      bookRef.current?.pageFlip()?.flip(FIRST_ENTRY_PAGE + idx);
      setRequestedEntryId(null);
    }, 80);
    return () => window.clearTimeout(timer);
  }, [requestedEntryId, sortedEntries, setRequestedEntryId]);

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
      key={viewedSeat}
      ref={bookRef}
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
      <div className="diary-stage flex items-center justify-center p-5 md:p-10">
        <div className="diary-book flex items-center justify-center">
          <p className="font-serif text-sm italic text-[#f0e6d2]/80 animate-pulse">
            Opening diary…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="diary-stage flex items-center justify-center overflow-x-clip p-4 md:p-8">
      <DiaryBookInner key={viewedSeat} viewedSeat={viewedSeat} sortedEntries={sortedEntries} />
    </div>
  );
}
