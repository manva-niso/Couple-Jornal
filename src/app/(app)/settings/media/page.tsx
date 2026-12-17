"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSeatStore } from "@/store/useSeatStore";
import { useAccountStore } from "@/store/useAccountStore";
import { toast } from "@/store/useToastStore";
import { formatEntryDate, getMediaPlayUrl, getSeatLabel } from "@/lib/format";
import AudioPlayer from "@/components/entries/AudioPlayer";
import { TrashIcon } from "@/components/ui/Icons";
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
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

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
    if (confirmingId !== id) {
      setConfirmingId(id);
      return;
    }
    setConfirmingId(null);

    try {
      const res = await fetch(`/api/media/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionSeat }),
      });
      if (res.ok) {
        setMedia((prev) => prev.filter((item) => item.id !== id));
        toast.success("Media file deleted.");
      } else {
        toast.error("Failed to delete media.");
      }
    } catch (error) {
      console.error(error);
      toast.error("An error occurred while deleting.");
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-4">
      <div>
        <h1 className="diary-display text-3xl italic text-[#3d2f1f]">Media Library</h1>
        <p className="mt-1 text-xs text-[#7a6045]">
          Listen to and manage sounds attached across your letters.
        </p>
      </div>

      <div className="flex flex-col gap-3">
        {isLoading ? (
          <p className="animate-pulse text-sm text-[#3d2f1f]/60">Loading media…</p>
        ) : media.length === 0 ? (
          <div className="rounded-xl border border-[#3d2f1f]/10 bg-[#fcf6e8]/70 p-8 text-center">
            <p className="text-sm text-[#7a6045]">No media files uploaded yet.</p>
          </div>
        ) : (
          <AnimatePresence>
            {media.map((item) => {
              const canDelete = item.entry.ownerSeat === sessionSeat;
              const isConfirming = confirmingId === item.id;
              return (
                <motion.div
                  key={item.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col gap-3 rounded-xl border border-[#3d2f1f]/15 bg-[#fcf6e8]/80 p-4 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {item.keyword && (
                          <span className="rounded-full bg-[#5b3a4f]/12 px-2 py-0.5 text-[11px] font-medium text-[#5b3a4f]">
                            &ldquo;{item.keyword}&rdquo;
                          </span>
                        )}
                        <span className="text-xs text-[#7a6045]">
                          {item.entry.tag || "Untitled"} · {formatEntryDate(item.entry.date)} ·{" "}
                          {getSeatLabel(item.entry.ownerSeat, seatNames)}
                        </span>
                      </div>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        onBlur={() => setConfirmingId(null)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                          isConfirming
                            ? "bg-red-700 text-white"
                            : "text-red-700/80 hover:bg-red-900/10 hover:text-red-800"
                        }`}
                      >
                        <TrashIcon className="h-3 w-3" />
                        <span>{isConfirming ? "Confirm delete?" : "Delete"}</span>
                      </button>
                    )}
                  </div>

                  <AudioPlayer
                    url={getMediaPlayUrl(item.id, item.label)}
                    label={
                      item.label ||
                      (item.type === "MUSIC" ? "Background Music" : "Sound Attachment")
                    }
                    keyword={item.keyword}
                  />
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
