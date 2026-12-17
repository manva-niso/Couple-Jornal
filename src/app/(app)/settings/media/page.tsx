"use client";

import React, { useEffect, useState } from "react";
import { useSeatStore } from "@/store/useSeatStore";
import { useAccountStore } from "@/store/useAccountStore";
import { formatEntryDate, getMediaPlayUrl, getSeatLabel } from "@/lib/format";
import type { Seat } from "@/types";

type MediaItem = {
  id: string;
  type: "SOUND" | "MUSIC";
  url: string;
  label: string | null;
  keyword: string | null;
  entry: {
    id: string;
    tag: string | null;
    date: string;
    ownerSeat: Seat;
  };
};

export default function MediaSettingsPage() {
  const sessionSeat = useSeatStore((s) => s.sessionSeat);
  const seatNames = useAccountStore((s) => s.seatNames);
  const fetchAccount = useAccountStore((s) => s.fetchAccount);
  const loaded = useAccountStore((s) => s.loaded);

  const [media, setMedia] = useState<MediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!loaded) fetchAccount();
  }, [fetchAccount, loaded]);

  useEffect(() => {
    fetch("/api/media")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        setMedia(Array.isArray(data) ? data : []);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to permanently delete this media file?")) return;

    try {
      const res = await fetch(`/api/media/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionSeat }),
      });
      if (res.ok) {
        setMedia((prev) => prev.filter((item) => item.id !== id));
      } else {
        alert("Failed to delete media.");
      }
    } catch (error) {
      console.error(error);
      alert("An error occurred while deleting.");
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div>
        <h1 className="text-2xl font-semibold text-[#3d2f1f]">Media Library</h1>
        <p className="mt-1 text-sm text-[#3d2f1f]/70">
          Manage your uploaded sounds and background music.
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {isLoading ? (
          <p className="animate-pulse text-sm text-[#3d2f1f]/60">Loading media...</p>
        ) : media.length === 0 ? (
          <div className="rounded-2xl border border-[#3d2f1f]/10 bg-white p-8 text-center shadow-sm">
            <p className="text-sm text-[#3d2f1f]/60">No media files uploaded yet.</p>
          </div>
        ) : (
          media.map((item) => {
            const canDelete = item.entry.ownerSeat === sessionSeat;
            return (
              <div
                key={item.id}
                className="flex flex-col gap-3 rounded-2xl border border-[#3d2f1f]/10 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium text-[#3d2f1f]">
                      {item.label || (item.type === "MUSIC" ? "Background Music" : "Sound Attachment")}
                    </span>
                    {item.keyword && (
                      <span className="rounded-full bg-[#5b3a4f]/10 px-2 py-0.5 text-[11px] font-medium text-[#5b3a4f]">
                        Keyword: &ldquo;{item.keyword}&rdquo;
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#8a7a63]">
                    Entry: {item.entry.tag || "Untitled"} ({formatEntryDate(item.entry.date)}) ·{" "}
                    {getSeatLabel(item.entry.ownerSeat, seatNames)}
                  </p>
                  <audio
                    controls
                    preload="none"
                    src={getMediaPlayUrl(item.id, item.label)}
                    className="mt-2 h-8 w-full max-w-xs"
                  />
                </div>
                {canDelete && (
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="w-fit rounded-full px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50"
                  >
                    Delete
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
