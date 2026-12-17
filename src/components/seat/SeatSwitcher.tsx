"use client";

import { motion } from "framer-motion";
import { useSeatStore } from "@/store/useSeatStore";
import { useAccountStore } from "@/store/useAccountStore";
import { getSeatLabel } from "@/lib/format";
import type { Seat } from "@/types";

const SEATS: Seat[] = ["USER_ONE", "USER_TWO"];

export default function SeatSwitcher() {
  const { viewedSeat, setViewedSeat } = useSeatStore();
  const seatNames = useAccountStore((s) => s.seatNames);

  return (
    <div
      role="group"
      aria-label="Seat perspective"
      className="flex items-center rounded-full bg-white/10 p-0.5 ring-1 ring-white/15"
    >
      {SEATS.map((seat) => {
        const isActive = viewedSeat === seat;
        const label = getSeatLabel(seat, seatNames);
        return (
          <button
            key={seat}
            type="button"
            onClick={() => setViewedSeat(seat)}
            aria-label={`View ${label}'s pages`}
            aria-pressed={isActive}
            className={`relative rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              isActive ? "text-[#f7e6ed]" : "text-[#e8d9c0]/80 hover:text-white"
            }`}
          >
            {isActive && (
              <motion.span
                layoutId="seat-active-pill"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-[#6e405a] shadow-sm"
              />
            )}
            <span className="relative z-10">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
