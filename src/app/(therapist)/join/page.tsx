"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { AgoraVideoCall } from "@/components/session/AgoraVideoCall";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export default function TherapistJoinPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get("sessionId");
  const [credentials, setCredentials] = useState<{
    sessionId: string;
    agoraRoomId: string;
    agoraToken: string;
    agoraUid: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setError("Missing session");
      return;
    }
    const run = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        setError("Unauthorized");
        return;
      }
      const res = await apiFetch(`/api/therapist/join-credentials?sessionId=${encodeURIComponent(sessionId)}`, {
        token: session.access_token,
      });
      const json = await res.json();
      const data = json.data ?? json;
      if (!res.ok) {
        setError(data.detail ?? data.error ?? "Failed to load");
        return;
      }
      setCredentials({
        sessionId: data.sessionId,
        agoraRoomId: data.agoraRoomId,
        agoraToken: data.agoraToken,
        agoraUid: data.agoraUid ?? 0,
      });
    };
    run();
  }, [sessionId]);

  const handleEndSession = useCallback(
    async (transcript: string) => {
      if (!sessionId) return;
      setCompleting(true);
      try {
        const res = await fetch(`${API_BASE}/api/sessions/complete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, transcript }),
        });
        if (res.ok) router.push(`/therapist/sessions/${sessionId}/post-session`);
      } finally {
        setCompleting(false);
      }
    },
    [sessionId, router]
  );

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p className="text-destructive">{error}</p>
      </div>
    );
  }
  if (!credentials) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <>
      <AgoraVideoCall
        channel={credentials.agoraRoomId}
        token={credentials.agoraToken}
        uid={credentials.agoraUid}
        sessionId={credentials.sessionId}
        isTherapist
        onEndSession={handleEndSession}
      />
      {completing && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/95">
          <p className="font-medium">Generating session notes…</p>
        </div>
      )}
    </>
  );
}
