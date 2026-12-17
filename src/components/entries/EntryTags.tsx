"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CloseIcon, PlusIcon } from "@/components/ui/Icons";

interface EntryTagsProps {
  tags: string[];
  editable: boolean;
  onChange: (tags: string[]) => void;
}

export default function EntryTags({ tags, editable, onChange }: EntryTagsProps) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  const commitDraft = () => {
    const cleaned = draft.trim().replace(/^#/, "");
    if (cleaned && !tags.some((t) => t.toLowerCase() === cleaned.toLowerCase())) {
      onChange([...tags, cleaned]);
    }
    setDraft("");
    setAdding(false);
  };

  const removeTag = (tag: string) => {
    onChange(tags.filter((t) => t !== tag));
  };

  if (!editable && tags.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      <AnimatePresence initial={false}>
        {tags.map((t) => (
          <motion.span
            key={t}
            layout
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.85 }}
            transition={{ duration: 0.15 }}
            className="group inline-flex items-center gap-1 rounded-full bg-[#3d2f1f]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#3d2f1f]"
          >
            #{t}
            {editable && (
              <button
                type="button"
                onClick={() => removeTag(t)}
                className="text-[#3d2f1f]/45 opacity-70 transition-opacity hover:text-[#3d2f1f] group-hover:opacity-100"
                aria-label={`Remove tag ${t}`}
              >
                <CloseIcon className="h-2.5 w-2.5" />
              </button>
            )}
          </motion.span>
        ))}
      </AnimatePresence>

      {editable &&
        (adding ? (
          <input
            autoFocus
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                commitDraft();
              }
              if (e.key === "Escape") {
                setDraft("");
                setAdding(false);
              }
            }}
            placeholder="tag…"
            className="w-20 border-b border-[#3d2f1f]/30 bg-transparent px-1 py-0.5 text-[11px] text-[#3d2f1f] outline-none placeholder:text-[#3d2f1f]/40"
          />
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] text-[#5c3e24]/85 transition-colors hover:bg-[#3d2f1f]/10 hover:text-[#3d2f1f]"
          >
            <PlusIcon className="h-2.5 w-2.5" />
            <span>tag</span>
          </button>
        ))}
    </div>
  );
}
