"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { useSeatStore } from "@/store/useSeatStore";
import { useAccountStore } from "@/store/useAccountStore";
import { useSoundPrefStore } from "@/store/useSoundPrefStore";
import { useEntries } from "@/hooks/useEntries";
import { getSeatLabel } from "@/lib/format";
import { VolumeIcon } from "@/components/ui/Icons";

export default function ProfileWindow() {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const viewedSeat = useSeatStore((s) => s.viewedSeat);
  const sessionSeat = useSeatStore((s) => s.sessionSeat);
  const seatNames = useAccountStore((s) => s.seatNames);
  const sfxEnabled = useSoundPrefStore((s) => s.sfxEnabled);
  const toggleSfx = useSoundPrefStore((s) => s.toggleSfx);
  const entries = useEntries((s) => s.entries);

  useEffect(() => {
    if (!expanded) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [expanded]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  const totalEntries = entries.length;
  const viewedEntries = entries.filter((e) => e.ownerSeat === viewedSeat).length;
  const draftCount = entries.filter((e) => !e.lastSavedAt).length;
  const viewedLabel = getSeatLabel(viewedSeat, seatNames);
  const sessionLabel = getSeatLabel(sessionSeat, seatNames);
  const badgeChar =
    seatNames[sessionSeat]?.trim()?.[0]?.toUpperCase() ||
    (sessionSeat === "USER_ONE" ? "1" : "2");

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-label={expanded ? "Collapse profile" : "Expand profile"}
        aria-expanded={expanded}
        className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-3 text-xs font-medium text-[#f5e9d6] ring-1 ring-white/15 transition-colors hover:bg-white/15"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#5b3a4f] text-xs font-semibold text-[#f5e9ee] shadow-sm">
          {badgeChar}
        </span>
        <span className="hidden sm:inline">{sessionLabel}</span>
      </button>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="absolute left-0 top-full z-50 mt-2 w-60 rounded-xl bg-[#f7f1e3] p-4 text-[#5b3a4f] shadow-2xl ring-1 ring-[#3d2f1f]/15"
          >
            <p className="mb-2 text-sm font-semibold">
              Viewing {viewedLabel}
            </p>
            <dl className="space-y-1 text-xs">
              <div className="flex justify-between">
                <dt>Total entries</dt>
                <dd className="font-medium">{totalEntries}</dd>
              </div>
              <div className="flex justify-between">
                <dt>{viewedLabel}&apos;s entries</dt>
                <dd className="font-medium">{viewedEntries}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Drafts</dt>
                <dd className="font-medium">{draftCount}</dd>
              </div>
            </dl>
            <div className="mt-4 space-y-1.5 border-t border-[#5b3a4f]/10 pt-3">
              <Link
                href="/settings/account"
                onClick={() => setExpanded(false)}
                className="block w-full rounded-md bg-[#5b3a4f]/10 py-1.5 text-center text-xs font-semibold transition-colors hover:bg-[#5b3a4f]/20"
              >
                Account Settings
              </Link>
              <Link
                href="/settings/media"
                onClick={() => setExpanded(false)}
                className="block w-full rounded-md bg-[#5b3a4f]/10 py-1.5 text-center text-xs font-semibold transition-colors hover:bg-[#5b3a4f]/20"
              >
                Media Library
              </Link>
              <Link
                href="/settings/permissions"
                onClick={() => setExpanded(false)}
                className="block w-full rounded-md bg-[#5b3a4f]/10 py-1.5 text-center text-xs font-semibold transition-colors hover:bg-[#5b3a4f]/20"
              >
                Permissions &amp; Rules
              </Link>
              <button
                type="button"
                onClick={toggleSfx}
                className="flex w-full items-center justify-center gap-1.5 rounded-md bg-[#5b3a4f]/10 py-1.5 text-xs font-semibold transition-colors hover:bg-[#5b3a4f]/20"
              >
                <VolumeIcon muted={!sfxEnabled} className="h-3.5 w-3.5" />
                <span>Paper Sounds: {sfxEnabled ? "On" : "Off"}</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full rounded-md bg-[#5b3a4f]/10 py-1.5 text-center text-xs font-semibold transition-colors hover:bg-[#5b3a4f]/20"
              >
                Log Out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
