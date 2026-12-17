import { create } from "zustand";
import type { MockEntry, MockMediaAttachment } from "@/types";
import { useSeatStore } from "@/store/useSeatStore";

interface EntriesState {
  entries: MockEntry[];
  loading: boolean;
  error: string | null;
  clearError: () => void;
  fetchEntries: () => Promise<void>;
  addEntry: (input: { date: string; tag: string | null }) => Promise<string | null>;
  updateEntry: (id: string, changes: Partial<MockEntry>) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  toggleUnlock: (id: string) => Promise<void>;
  attachMediaLocal: (entryId: string, attachment: MockMediaAttachment) => void;
  removeMediaLocal: (entryId: string, attachmentId: string) => void;
}

export const useEntries = create<EntriesState>()((set, get) => ({
  entries: [],
  loading: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchEntries: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch("/api/entries");
      if (!res.ok) throw new Error("Failed to load entries.");
      const data = await res.json();
      set({ entries: data.entries, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  addEntry: async ({ date, tag }) => {
    const sessionSeat = useSeatStore.getState().sessionSeat;
    try {
      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, tag, sessionSeat }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        set({ error: data.error ?? "Failed to create entry." });
        return null;
      }
      const { entry } = await res.json();
      set((state) => ({ entries: [...state.entries, entry], error: null }));
      return entry.id as string;
    } catch {
      set({ error: "Couldn't reach the server while creating entry." });
      return null;
    }
  },

  updateEntry: async (id, changes) => {
    const sessionSeat = useSeatStore.getState().sessionSeat;
    const previous = get().entries;
    set((state) => ({
      entries: state.entries.map((e) => (e.id === id ? { ...e, ...changes } : e)),
    }));
    try {
      const res = await fetch(`/api/entries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionSeat, changes }),
      });
      if (res.ok) {
        const { entry } = await res.json();
        set((state) => ({
          entries: state.entries.map((e) => (e.id === id ? entry : e)),
          error: null,
        }));
      } else {
        const data = await res.json().catch(() => ({}));
        set({ entries: previous, error: data.error ?? "Failed to save changes." });
      }
    } catch {
      set({ entries: previous, error: "Couldn't reach the server while saving." });
    }
  },

  deleteEntry: async (id) => {
    const sessionSeat = useSeatStore.getState().sessionSeat;
    const previous = get().entries;
    set((state) => ({ entries: state.entries.filter((e) => e.id !== id) }));
    try {
      const res = await fetch(`/api/entries/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionSeat }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        set({ entries: previous, error: data.error ?? "Failed to delete entry." });
      } else {
        set({ error: null });
      }
    } catch {
      set({ entries: previous, error: "Couldn't reach the server while deleting." });
    }
  },

  toggleUnlock: async (id) => {
    const sessionSeat = useSeatStore.getState().sessionSeat;
    try {
      const res = await fetch(`/api/entries/${id}/permission`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionSeat }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        set({ error: data.error ?? "Failed to toggle entry lock." });
        return;
      }
      const { entry } = await res.json();
      set((state) => ({
        entries: state.entries.map((e) => (e.id === id ? entry : e)),
        error: null,
      }));
    } catch {
      set({ error: "Couldn't reach the server while updating permissions." });
    }
  },

  attachMediaLocal: (entryId, attachment) => {
    set((state) => ({
      entries: state.entries.map((e) =>
        e.id === entryId ? { ...e, media: [...e.media, attachment] } : e
      ),
    }));
  },

  removeMediaLocal: (entryId, attachmentId) => {
    set((state) => ({
      entries: state.entries.map((e) =>
        e.id === entryId
          ? { ...e, media: e.media.filter((m) => m.id !== attachmentId) }
          : e
      ),
    }));
  },
}));
