import { create } from "zustand";
import type { Seat } from "@/types";
import type { SeatDisplayNames } from "@/lib/format";

interface SeatInfo {
  displayName: string;
  configured: boolean;
}

interface AccountResponse {
  identifier: string;
  sessionSeat: Seat;
  seats: Record<Seat, SeatInfo>;
}

interface AccountState {
  identifier: string;
  seats: Record<Seat, SeatInfo>;
  seatNames: SeatDisplayNames;
  loading: boolean;
  loaded: boolean;
  error: string | null;
  fetchAccount: () => Promise<void>;
  updateIdentifier: (identifier: string) => Promise<{ ok: boolean; error?: string }>;
  updateSeatCredential: (input: {
    seat: Seat;
    sessionSeat: Seat;
    displayName?: string;
    pin?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

function toSeatNames(seats: Record<Seat, SeatInfo>): SeatDisplayNames {
  return {
    USER_ONE: seats.USER_ONE.displayName,
    USER_TWO: seats.USER_TWO.displayName,
  };
}

export const useAccountStore = create<AccountState>()((set) => ({
  identifier: "",
  seats: {
    USER_ONE: { displayName: "", configured: true },
    USER_TWO: { displayName: "", configured: false },
  },
  seatNames: {},
  loading: false,
  loaded: false,
  error: null,

  fetchAccount: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch("/api/account");
      if (!res.ok) throw new Error("Failed to load account settings.");
      const data = (await res.json()) as AccountResponse;
      set({
        identifier: data.identifier,
        seats: data.seats,
        seatNames: toSeatNames(data.seats),
        loading: false,
        loaded: true,
      });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  updateIdentifier: async (identifier) => {
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error ?? "Failed to update identifier." };
      }
      set({
        identifier: data.identifier,
        seats: data.seats,
        seatNames: toSeatNames(data.seats),
      });
      return { ok: true };
    } catch {
      return { ok: false, error: "Couldn't reach the server. Try again." };
    }
  },

  updateSeatCredential: async ({ seat, sessionSeat, displayName, pin }) => {
    try {
      const res = await fetch("/api/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seat, sessionSeat, displayName, pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error ?? "Failed to update seat." };
      }
      set({
        identifier: data.identifier,
        seats: data.seats,
        seatNames: toSeatNames(data.seats),
      });
      return { ok: true };
    } catch {
      return { ok: false, error: "Couldn't reach the server. Try again." };
    }
  },
}));
