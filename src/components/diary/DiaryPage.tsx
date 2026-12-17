"use client";

import { useState } from "react";
import type { MockEntry } from "@/types";
import { useSeatStore } from "@/store/useSeatStore";
import { useAccountStore } from "@/store/useAccountStore";
import { useEntries } from "@/hooks/useEntries";
import { canEdit } from "@/lib/permissions";
import { formatEntryDate, getSeatLabel } from "@/lib/format";
import EntryCard from "@/components/entries/EntryCard";
import SoundDots from "@/components/entries/SoundDots";
import EntryTags from "@/components/entries/EntryTags";

interface DiaryPageProps {
  entry: MockEntry;
  pageNumber: number;
  totalPages: number;
  onBackToIndex: () => void;
  onFlipNext?: () => void;
  onFlipPrev?: () => void;
}

export default function DiaryPage({
  entry,
  pageNumber,
  totalPages,
  onBackToIndex,
  onFlipNext,
  onFlipPrev,
}: DiaryPageProps) {
  const sessionSeat = useSeatStore((s) => s.sessionSeat);
  const seatNames = useAccountStore((s) => s.seatNames);
  const updateEntry = useEntries((s) => s.updateEntry);
  const attachMediaLocal = useEntries((s) => s.attachMediaLocal);
  const removeMediaLocal = useEntries((s) => s.removeMediaLocal);

  const isOwner = sessionSeat === entry.ownerSeat;
  const editable = canEdit(entry, sessionSeat);

  const [isEditingHeading, setIsEditingHeading] = useState(false);
  const [draftTag, setDraftTag] = useState(entry.tag ?? "");

  const commitHeading = () => {
    setIsEditingHeading(false);
    const trimmed = draftTag.trim();
    if (trimmed === (entry.tag ?? "")) return;
    updateEntry(entry.id, { tag: trimmed || null });
  };

  const handleRemoveMedia = async (attachmentId: string) => {
    try {
      const res = await fetch(`/api/media/${attachmentId}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionSeat }),
      });
      if (res.ok) {
        removeMediaLocal(entry.id, attachmentId);
      }
    } catch (error) {
      console.error("Failed to delete media:", error);
    }
  };

  return (
    <div className="diary-single-page relative flex min-h-0 flex-col">
      {/* Top header bar: Index link, page indicator, SoundDots (no overlap) */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToIndex}
          className="w-fit text-xs font-medium uppercase tracking-[0.16em] text-[#806250] transition-colors hover:text-[#3d2f1f]"
        >
          ← Index
        </button>

        <span className="text-[11px] font-serif text-[#947461]">
          {pageNumber} / {totalPages}
        </span>

        <div className="flex min-w-[2rem] justify-end">
          <SoundDots
            entryId={entry.id}
            media={entry.media ?? []}
            editable={editable}
            onAttach={(attachment) => attachMediaLocal(entry.id, attachment)}
            onRemove={handleRemoveMedia}
          />
        </div>
      </div>

      {/* Heading & metadata */}
      <div className="mt-3 px-2">
        {isEditingHeading ? (
          <input
            autoFocus
            value={draftTag}
            placeholder="Untitled"
            onChange={(e) => setDraftTag(e.target.value)}
            onBlur={commitHeading}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") {
                setDraftTag(entry.tag ?? "");
                setIsEditingHeading(false);
              }
            }}
            className="diary-display w-full bg-transparent text-center text-2xl italic leading-none outline-none placeholder:not-italic placeholder:text-[#a3907c] md:text-3xl"
          />
        ) : isOwner ? (
          <button
            type="button"
            onClick={() => {
              setDraftTag(entry.tag ?? "");
              setIsEditingHeading(true);
            }}
            className="diary-display w-full text-center text-2xl italic leading-none outline-none md:text-3xl"
          >
            {entry.tag ?? "Untitled"}
          </button>
        ) : (
          <p className="diary-display text-center text-2xl italic leading-none md:text-3xl">
            {entry.tag ?? "Untitled"}
          </p>
        )}
      </div>

      <p className="mt-1.5 text-center text-xs tracking-wide text-[#806250]">
        {formatEntryDate(entry.date)} · {getSeatLabel(entry.ownerSeat, seatNames)}
      </p>

      <div className="mt-2 px-2">
        <EntryTags
          tags={entry.tags ?? []}
          editable={isOwner}
          onChange={(tags) => updateEntry(entry.id, { tags })}
        />
      </div>

      {/* Scrollable writing surface */}
      <div className="diary-scroll-area mt-3 min-h-0 flex-1 overflow-y-auto pr-1">
        <EntryCard key={entry.id} entry={entry} variant="diary" />
      </div>

      {/* Dedicated bottom corner page-turn bar (never interrupts typing) */}
      <div className="mt-2 flex items-center justify-between border-t border-[#3d2f1f]/10 pt-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#765746]">
        <button
          type="button"
          onClick={onFlipPrev}
          disabled={!onFlipPrev}
          className="rounded px-2 py-0.5 transition-colors hover:bg-[#3d2f1f]/10 disabled:opacity-30"
        >
          ‹ Prev
        </button>
        <button
          type="button"
          onClick={onFlipNext}
          disabled={!onFlipNext}
          className="rounded px-2 py-0.5 transition-colors hover:bg-[#3d2f1f]/10 disabled:opacity-30"
        >
          Next ›
        </button>
      </div>
    </div>
  );
}
