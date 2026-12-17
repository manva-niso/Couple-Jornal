"use client";

import { useMemo } from "react";
import type { MockEntry } from "@/types";
import IndexGrid from "@/components/entries/IndexGrid";
import TagFilterBar from "@/components/entries/TagFilterBar";
import { useFilterStore } from "@/store/useFilterStore";

interface DiaryIndexPageProps {
  entries: MockEntry[];
  onSelect: (id: string) => void;
  onBackToCover?: () => void;
}

export default function DiaryIndexPage({
  entries,
  onSelect,
  onBackToCover,
}: DiaryIndexPageProps) {
  const query = useFilterStore((s) => s.query);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        (e.tag && e.tag.toLowerCase().includes(q)) ||
        e.tags?.some((t) => t.toLowerCase().includes(q))
    );
  }, [entries, query]);

  return (
    <div className="diary-single-page flex min-h-0 flex-col">
      <div className="flex items-center justify-between">
        <p className="diary-kicker">Contents</p>
        {onBackToCover && (
          <button
            type="button"
            onClick={onBackToCover}
            className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#806250] transition-colors hover:text-[#3d2f1f]"
          >
            ← Cover
          </button>
        )}
      </div>
      <h3 className="diary-display mt-2 text-3xl italic">Index</h3>
      <div className="diary-rule" />
      <TagFilterBar entries={entries} />
      <div className="min-h-0 flex-1 overflow-y-auto pr-1">
        <IndexGrid entries={filteredEntries} onSelect={onSelect} />
      </div>
    </div>
  );
}
