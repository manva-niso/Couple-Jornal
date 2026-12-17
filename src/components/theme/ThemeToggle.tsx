"use client";

import { motion } from "framer-motion";
import { useThemeStore } from "@/store/useThemeStore";
import type { ThemeMode } from "@/types";

function ScrollIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 6c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2-2H6a2 2 0 0 1-2-2V6z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M8 9h8M8 13h8M8 17h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function DiaryIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 5a2 2 0 0 1 2-2h5v18H6a2 2 0 0 1-2-2V5zM19 3h-5v18h5a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
    </svg>
  );
}

const OPTIONS: { mode: ThemeMode; label: string; icon: React.ReactNode }[] = [
  { mode: "SCROLL", label: "Scroll", icon: <ScrollIcon /> },
  { mode: "DIARY", label: "Diary", icon: <DiaryIcon /> },
];

export default function ThemeToggle() {
  const { themeMode, setThemeMode } = useThemeStore();

  return (
    <div
      role="group"
      aria-label="Journal view mode"
      className="flex items-center rounded-full bg-white/10 p-0.5 ring-1 ring-white/15"
    >
      {OPTIONS.map(({ mode, label, icon }) => {
        const isActive = themeMode === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => setThemeMode(mode)}
            aria-label={`Switch to ${label} view`}
            aria-pressed={isActive}
            className={`relative flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              isActive ? "text-[#2c1715]" : "text-[#e8d9c0]/80 hover:text-white"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="theme-active-pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#f3dfb4] shadow-sm"
              />
            )}
            <span className="relative z-10 flex items-center gap-1.5">
              {icon}
              <span>{label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
