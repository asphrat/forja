import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { SessionLevel } from '../engine/types';

/** Rascunho da sessão entre Previsão → Ritual → Sessão. */
export interface SessionDraft {
  taskId?: string;
  goal: string;
  plannedMin: number;
  level: SessionLevel;
  location?: string;
}

interface State {
  draft: SessionDraft | null;
  setDraft: (d: SessionDraft | null) => void;
  patch: (p: Partial<SessionDraft>) => void;
}

export const useSessionDraft = create<State>()(
  persist(
    (set) => ({
      draft: null,
      setDraft: (draft) => set({ draft }),
      patch: (p) => set((s) => ({ draft: s.draft ? { ...s.draft, ...p } : null })),
    }),
    { name: 'forja-session-draft', storage: createJSONStorage(() => sessionStorage) },
  ),
);
