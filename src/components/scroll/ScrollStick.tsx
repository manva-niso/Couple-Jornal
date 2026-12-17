"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { MockEntry } from "@/types";
import IndexGrid from "@/components/entries/IndexGrid";
import TagFilterBar from "@/components/entries/TagFilterBar";
import ScrollRoller from "@/components/scroll/ScrollRoller";

interface ScrollStickProps {
  allEntries: MockEntry[];
  entries: MockEntry[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export default function ScrollStick({
  allEntries,
  entries,
  activeId,
  onSelect,
}: ScrollStickProps) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const handleSelect = (id: string) => {
    onSelect(id);
    setOpen(false);
  };

  useEffect(() => {
    if (!open) return;
    const handleClick = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div ref={panelRef} className="relative z-20 w-full">
      <ScrollRoller
        position="top"
        onFinialClick={() => setOpen((o) => !o)}
        ariaExpanded={open}
      >
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="z-10 rounded-full border border-[#3d1d09]/45 bg-[#f4dc9e]/90 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3d1a08] shadow-sm transition-colors hover:bg-[#fff0c6]"
        >
          Index · {entries.length} {open ? "▴" : "▾"}
        </button>
      </ScrollRoller>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="scroll-indexer-panel"
          >
            <p className="scroll-indexer-title">Scroll Contents</p>
            <TagFilterBar entries={allEntries} />
            <IndexGrid entries={entries} activeId={activeId} onSelect={handleSelect} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
