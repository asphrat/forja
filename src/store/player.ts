import { create } from 'zustand';

/** Estado do player de rotina (tela a tela). */
interface PlayerState {
  routineId: string | null;
  index: number;
  stepStartedAt: number;
  start: (routineId: string) => void;
  next: () => void;
  prev: () => void;
  stop: () => void;
}

export const usePlayer = create<PlayerState>((set) => ({
  routineId: null,
  index: 0,
  stepStartedAt: 0,
  start: (routineId) => set({ routineId, index: 0, stepStartedAt: Date.now() }),
  next: () => set((s) => ({ index: s.index + 1, stepStartedAt: Date.now() })),
  prev: () => set((s) => ({ index: Math.max(0, s.index - 1), stepStartedAt: Date.now() })),
  stop: () => set({ routineId: null, index: 0 }),
}));
