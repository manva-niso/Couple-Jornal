import { create } from "zustand";
import { persist } from "zustand/middleware";

interface SoundPrefState {
  sfxEnabled: boolean;
  toggleSfx: () => void;
}

export const useSoundPrefStore = create<SoundPrefState>()(
  persist(
    (set) => ({
      sfxEnabled: true,
      toggleSfx: () => set((s) => ({ sfxEnabled: !s.sfxEnabled })),
    }),
    { name: "chitthiya-sfx" }
  )
);
