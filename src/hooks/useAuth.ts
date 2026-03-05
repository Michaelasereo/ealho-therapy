"use client";

import { useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";

type Role = "patient" | "therapist" | "admin";

export function useAuth() {
  const router = useRouter();
  const { user, role, status, setUser, setRole, setStatus, clearUser } = useAuthStore();
  const supabase = createClient();

  const syncSession = useCallback(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        const meta = session.user.app_metadata as { role?: Role; status?: string };
        setUser(session.user);
        setRole((meta?.role as Role) ?? null);
        setStatus(meta?.status ?? null);
      } else {
        clearUser();
      }
    });
  }, [setUser, setRole, setStatus, clearUser, supabase.auth]);

  useEffect(() => {
    syncSession();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      syncSession();
    });
    return () => subscription.unsubscribe();
  }, [syncSession, supabase.auth]);

  const getCurrentUser = () => user;
  const getRole = () => role;
  const getStatus = () => status;
  const isTherapist = () => role === "therapist";
  const isPatient = () => role === "patient";
  const isAdmin = () => role === "admin";

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    clearUser();
    router.push("/login");
    router.refresh();
  }, [supabase.auth, clearUser, router]);

  return {
    user,
    role,
    status,
    getCurrentUser,
    getRole,
    getStatus,
    isTherapist,
    isPatient,
    isAdmin,
    signOut,
    syncSession,
  };
}
