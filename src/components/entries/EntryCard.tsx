"use client";

import { useState } from "react";
import type { MockEntry } from "@/types";
import { canEdit, isWindowOpen } from "@/lib/permissions";
import { formatEntryDate, getSeatLabel } from "@/lib/format";
import { useSeatStore } from "@/store/useSeatStore";
import { useAccountStore } from "@/store/useAccountStore";
import { useEntries } from "@/hooks/useEntries";
import EntryEditor from "@/components/entries/EntryEditor";
import EditWindowBadge from "@/components/entries/EditWindowBadge";
import UnlockToggle from "@/components/entries/UnlockToggle";
import SoundDots from "@/components/entries/SoundDots";
import EntryTags from "@/components/entries/EntryTags";

interface EntryCardProps {
  entry: MockEntry;
  variant?: "scroll" | "diary";
}

function LockIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
      <rect x="5" y="11" width="14" height="9" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
      <path
        d="M4 7h16M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3m2 0v13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V7h12z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function EntryCard({
  entry,
  variant = "scroll",
}: EntryCardProps) {
  const sessionSeat = useSeatStore((s) => s.sessionSeat);
  const seatNames = useAccountStore((s) => s.seatNames);
  const updateEntry = useEntries((s) => s.updateEntry);
  const deleteEntry = useEntries((s) => s.deleteEntry);
  const attachMediaLocal = useEntries((s) => s.attachMediaLocal);
  const removeMediaLocal = useEntries((s) => s.removeMediaLocal);

  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isEditingTag, setIsEditingTag] = useState(false);
  const [tagDraft, setTagDraft] = useState(entry.tag ?? "");

  const handleTagCommit = () => {
    setIsEditingTag(false);
    const trimmed = tagDraft.trim();
    if (trimmed === (entry.tag ?? "")) return;
    updateEntry(entry.id, { tag: trimmed || null });
  };

  const handleTagsChange = (tags: string[]) => {
    updateEntry(entry.id, { tags });
  };

  const formattedDate = formatEntryDate(entry.date);
  const ownerLabel = getSeatLabel(entry.ownerSeat, seatNames);

  const editable = canEdit(entry, sessionSeat);
  const isOwner = sessionSeat === entry.ownerSeat;
  const windowOpen = isWindowOpen(entry.lastSavedAt);

  const handleSave = async (html: string) => {
    await updateEntry(entry.id, { content: html });
  };

  const handleDelete = () => {
    if (!confirmingDelete) {
      setConfirmingDelete(true);
      return;
    }
    deleteEntry(entry.id);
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
    <div
      className={
        variant === "diary"
          ? "flex h-full flex-col gap-3"
          : "scroll-entry relative flex flex-col gap-2"
      }
    >
      {variant !== "diary" && (
        <>
          <div className="flex items-center justify-between gap-4 border-b border-[#3d2f1f]/10 pb-2 text-sm text-[#8a7a63]">
            <span>{formattedDate}</span>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#e8ddc7] px-2.5 py-0.5 text-xs text-[#3d2f1f]">
                {ownerLabel}
              </span>
              <SoundDots
                entryId={entry.id}
                media={entry.media}
                editable={editable}
                onAttach={(attachment) => attachMediaLocal(entry.id, attachment)}
                onRemove={handleRemoveMedia}
              />
            </div>
          </div>

          <div className="flex justify-center pt-1">
            {isEditingTag ? (
              <input
                autoFocus
                value={tagDraft}
                placeholder="Untitled"
                onChange={(e) => setTagDraft(e.target.value)}
                onBlur={handleTagCommit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                  if (e.key === "Escape") {
                    setTagDraft(entry.tag ?? "");
                    setIsEditingTag(false);
                  }
                }}
                className="diary-display w-full bg-transparent text-center text-3xl italic leading-none outline-none placeholder:not-italic placeholder:text-[#a3907c] md:text-4xl"
              />
            ) : entry.tag ? (
              isOwner ? (
                <button
                  type="button"
                  onClick={() => {
                    setTagDraft(entry.tag ?? "");
                    setIsEditingTag(true);
                  }}
                  className="diary-display w-full text-center text-3xl italic leading-none outline-none md:text-4xl"
                >
                  {entry.tag}
                </button>
              ) : (
                <p className="diary-display text-center text-3xl italic leading-none md:text-4xl">
                  {entry.tag}
                </p>
              )
            ) : isOwner ? (
              <button
                type="button"
                onClick={() => {
                  setTagDraft("");
                  setIsEditingTag(true);
                }}
                className="diary-display w-full text-center text-3xl italic leading-none text-[#a3907c] outline-none md:text-4xl"
              >
                Untitled
              </button>
            ) : (
              <p className="diary-display text-center text-3xl italic leading-none text-[#a3907c] md:text-4xl">
                Untitled
              </p>
            )}
          </div>
          <EntryTags tags={entry.tags ?? []} editable={isOwner} onChange={handleTagsChange} />
        </>
      )}

      {/* Always render EntryEditor so KeywordSoundBinder is active across all pages */}
      <EntryEditor
        entryId={entry.id}
        content={entry.content}
        editable={editable}
        minHeightClass={variant === "diary" ? "min-h-[9rem]" : "min-h-[14rem]"}
        onSave={handleSave}
        onMediaAttach={(attachment) => attachMediaLocal(entry.id, attachment)}
        onMediaRemove={(attachmentId) => removeMediaLocal(entry.id, attachmentId)}
      />

      {!entry.lastSavedAt && (
        <span className="text-xs italic text-[#b08a5a]">Draft — not saved yet</span>
      )}

      <div className="flex items-center justify-between gap-2 pt-1">
        <div>
          {isOwner && windowOpen && <EditWindowBadge lastSavedAt={entry.lastSavedAt} />}
          {isOwner && entry.lastSavedAt && !windowOpen && !entry.unlockedForOwnerEdit && (
            <span className="inline-flex items-center gap-1 text-xs text-[#8a7a63]">
              <LockIcon /> Editing window closed
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* Allow entry owner to delete regardless of edit window state */}
          {isOwner && (
            <button
              onClick={handleDelete}
              onBlur={() => setConfirmingDelete(false)}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs transition-colors ${
                confirmingDelete
                  ? "bg-red-600 text-white"
                  : "text-[#8a7a63] hover:bg-red-50 hover:text-red-600"
              }`}
            >
              <TrashIcon /> {confirmingDelete ? "Confirm delete?" : "Delete"}
            </button>
          )}
          <UnlockToggle
            key={`${entry.id}-${entry.unlockedForOwnerEdit}`}
            entry={entry}
            activeSeat={sessionSeat}
          />
        </div>
      </div>
    </div>
  );
}
