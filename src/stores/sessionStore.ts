import { create } from "zustand";

interface SessionState {
  activeSessionId: string | null;
  isInCall: boolean;
  setActiveSessionId: (id: string | null) => void;
  setIsInCall: (value: boolean) => void;
  reset: () => void;
}

const initialState = {
  activeSessionId: null,
  isInCall: false,
};

export const useSessionStore = create<SessionState>((set) => ({
  ...initialState,
  setActiveSessionId: (activeSessionId) => set({ activeSessionId }),
  setIsInCall: (isInCall) => set({ isInCall }),
  reset: () => set(initialState),
}));
