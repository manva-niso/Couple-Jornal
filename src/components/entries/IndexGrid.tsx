"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { formatEntryDate, stripHtml } from "@/lib/format";
import type { MockEntry } from "@/types";

const COLS = 3;
const ROWS = 6;
const PER_PAGE = COLS * ROWS;

interface IndexGridProps {
  entries: MockEntry[];
  activeId?: string | null;
  onSelect: (id: string) => void;
}

export default function IndexGrid({ entries, activeId, onSelect }: IndexGridProps) {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(entries.length / PER_PAGE));
  const safePage = Math.min(page, totalPages - 1);
  const start = safePage * PER_PAGE;
  const pageEntries = entries.slice(start, start + PER_PAGE);

  if (entries.length === 0) {
    return (
      <p className="py-8 text-center font-serif text-xs italic text-[#8a7a63]">
        No matching entries found.
      </p>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
        {pageEntries.map((entry, i) => {
          const isActive = activeId === entry.id;
          const snippet = stripHtml(entry.content || "");
          const mediaCount = entry.media?.length ?? 0;

          return (
            <motion.button
              key={entry.id}
              layout
              type="button"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, delay: Math.min(i * 0.02, 0.2) }}
              className={`diary-index-btn items-start text-left p-2.5 ${
                isActive ? "ring-2 ring-[#5b3a4f]/60" : ""
              }`}
              onClick={() => onSelect(entry.id)}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="idx-num">
                  {String(start + i + 1).padStart(2, "0")}
                </span>
                <div className="flex items-center gap-1.5">
                  {mediaCount > 0 && (
                    <span className="text-[10px] text-[#5b3a4f]" title={`${mediaCount} sound(s)`}>
                      ♪{mediaCount}
                    </span>
                  )}
                  <span className="idx-date">
                    {formatEntryDate(entry.date, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
              <span className="idx-tag mt-0.5 w-full text-left text-sm">
                {entry.tag ?? "Untitled"}
              </span>
              {snippet ? (
                <span className="line-clamp-1 w-full text-[11px] leading-snug text-[#7a6855]">
                  {snippet}
                </span>
              ) : (
                <span className="text-[11px] italic text-[#a3907c]">Empty draft</span>
              )}
            </motion.button>
          );
        })}
      </div>

      {totalPages > 1 && (
        <div className="diary-index-pagination mt-3">
          <button
            type="button"
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            disabled={safePage === 0}
          >
            ‹ Prev
          </button>
          <span className="page-indicator">
            {safePage + 1} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={safePage >= totalPages - 1}
          >
            Next ›
          </button>
        </div>
      )}
    </>
  );
}
