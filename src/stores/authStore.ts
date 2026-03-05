import { create } from "zustand";
import type { User } from "@supabase/supabase-js";

type Role = "patient" | "therapist" | "admin";
type TherapistStatus = "pending" | "approved" | "rejected" | "suspended";

interface AuthState {
  user: User | null;
  role: Role | null;
  status: TherapistStatus | string | null;
  isLoading: boolean;
  setUser: (user: User | null) => void;
  setRole: (role: Role | null) => void;
  setStatus: (status: TherapistStatus | string | null) => void;
  setIsLoading: (loading: boolean) => void;
  clearUser: () => void;
  reset: () => void;
}

const initialState = {
  user: null as User | null,
  role: null as Role | null,
  status: null as TherapistStatus | string | null,
  isLoading: false,
};

export const useAuthStore = create<AuthState>((set) => ({
  ...initialState,
  setUser: (user) => set({ user }),
  setRole: (role) => set({ role }),
  setStatus: (status) => set({ status }),
  setIsLoading: (isLoading) => set({ isLoading }),
  clearUser: () => set(initialState),
  reset: () => set(initialState),
}));
