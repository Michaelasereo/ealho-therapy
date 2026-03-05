"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AgoraVideoCall } from "@/components/session/AgoraVideoCall";
import { useAuth } from "@/hooks/useAuth";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export default function SessionJoinPage() {
  const router = useRouter();
  const { isTherapist } = useAuth();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"valid" | "expired" | "invalid" | "loading">("loading");
  const [sessionDetails, setSessionDetails] = useState<{
    sessionId?: string;
    therapistName?: string;
    date?: string;
    time?: string;
  } | null>(null);
  const [joinCredentials, setJoinCredentials] = useState<{
    sessionId: string;
    agoraRoomId: string;
    agoraToken: string;
    agoraUid: number;
  } | null>(null);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!token?.trim()) {
      setStatus("invalid");
      return;
    }
    fetch(`${API_BASE}/api/bookings/session-by-token?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const json = await r.json();
        const data = json.data ?? json;
        if (r.ok && data.bookingId) {
          setStatus("valid");
          setSessionDetails({
            sessionId: data.sessionId,
            therapistName: data.therapistName,
            date: data.date,
            time: data.startTime,
          });
        } else if (r.status === 400 && (json.detail ?? "").toLowerCase().includes("expired")) {
          setStatus("expired");
        } else {
          setStatus("invalid");
        }
      })
      .catch(() => setStatus("invalid"));
  }, [token]);

  const handleJoin = useCallback(() => {
    if (!token?.trim()) return;
    fetch(`${API_BASE}/api/bookings/join-credentials?token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const json = await r.json();
        const data = json.data ?? json;
        if (r.ok && data.sessionId && data.agoraRoomId && data.agoraToken != null) {
          setJoinCredentials({
            sessionId: data.sessionId,
            agoraRoomId: data.agoraRoomId,
            agoraToken: data.agoraToken,
            agoraUid: Number(data.agoraUid) || 0,
          });
        }
      })
      .catch(() => setStatus("invalid"));
  }, [token]);

  const handleEndSession = useCallback(
    async (transcript: string) => {
      const sessionId = joinCredentials?.sessionId ?? sessionDetails?.sessionId;
      if (!sessionId) return;
      setCompleting(true);
      setCompleteError(null);
      try {
        const res = await fetch(`${API_BASE}/api/sessions/complete`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId, transcript }),
        });
        const json = await res.json();
        if (!res.ok) {
          setCompleteError(json.detail ?? json.error ?? "Failed to complete session");
          setCompleting(false);
          return;
        }
        if (isTherapist()) {
          router.push(`/therapist/sessions/${sessionId}/post-session`);
        } else {
          router.push(`/sessions/${sessionId}/feedback`);
        }
      } catch {
        setCompleteError("Something went wrong");
        setCompleting(false);
      }
    },
    [joinCredentials, sessionDetails, router, isTherapist]
  );

  if (joinCredentials && (joinCredentials.agoraToken || sessionDetails?.sessionId)) {
    return (
      <>
        <AgoraVideoCall
          channel={joinCredentials.agoraRoomId}
          token={joinCredentials.agoraToken}
          uid={joinCredentials.agoraUid}
          sessionId={joinCredentials.sessionId}
          onEndSession={handleEndSession}
        />
        {completing && (
          <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background/95">
            <p className="text-lg font-medium">Generating your session notes…</p>
            <p className="text-sm text-muted-foreground mt-2">This may take about 30 seconds.</p>
            {completeError && (
              <>
                <p className="text-destructive mt-4">{completeError}</p>
                <Button className="min-h-[48px] mt-4" onClick={() => setCompleting(false)}>
                  Retry
                </Button>
              </>
            )}
          </div>
        )}
      </>
    );
  }

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (status === "expired") {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-[375px]">
          <CardHeader>
            <CardTitle>Session link expired</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              This session link has expired. If you need a new link, please contact support.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (status === "invalid") {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <Card className="w-full max-w-[375px]">
          <CardHeader>
            <CardTitle>Invalid session link</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              This session link is invalid. Please check the link or contact support.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-[375px]">
        <CardHeader>
          <CardTitle>Join your session</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {sessionDetails && (
            <div className="rounded-lg border bg-muted/50 p-4 text-sm">
              <p><strong>Therapist:</strong> {sessionDetails.therapistName}</p>
              <p><strong>Date:</strong> {sessionDetails.date}</p>
              <p><strong>Time:</strong> {sessionDetails.time} WAT</p>
            </div>
          )}
          <Button
            className="h-12 min-h-[48px] w-full"
            style={{ backgroundColor: "#1A7A4A" }}
            onClick={handleJoin}
          >
            Join Session
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
