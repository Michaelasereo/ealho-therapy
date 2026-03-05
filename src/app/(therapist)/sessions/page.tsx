"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const BRAND_GREEN = "#1A7A4A";

function useTherapistDashboard() {
  return useQuery({
    queryKey: ["therapist-dashboard"],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const res = await apiFetch("/api/therapist/dashboard", { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
  });
}

function canJoin(dateStr: string, startTime: string): boolean {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [h, min] = (startTime || "0:0").split(":").map(Number);
  const start = new Date(y, m - 1, d, h, min);
  const now = new Date();
  const tenMins = new Date(start.getTime() - 10 * 60 * 1000);
  return now >= tenMins && now <= new Date(start.getTime() + 2 * 60 * 1000);
}

export default function TherapistSessionsPage() {
  const { data, isLoading, error } = useTherapistDashboard();
  const [filter, setFilter] = useState<"upcoming" | "completed" | "all">("upcoming");
  const [view, setView] = useState<"week" | "month">("week");
  const [selectedSession, setSelectedSession] = useState<Record<string, unknown> | null>(null);

  if (isLoading || error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        {error ? <p className="text-destructive">Failed to load.</p> : <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />}
      </div>
    );
  }

  const todaySessions = (data.todaySessions ?? []) as Record<string, unknown>[];
  const upcomingSessions = (data.upcomingSessions ?? []) as Record<string, unknown>[];
  const allSessions = [...todaySessions, ...upcomingSessions];
  const filtered = filter === "completed" ? [] : filter === "upcoming" ? allSessions : allSessions;

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-xl font-semibold">Session schedule</h1>
        <div className="flex gap-2">
          {(["upcoming", "completed", "all"] as const).map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              size="sm"
              className="min-h-[48px]"
              style={filter === f ? { backgroundColor: BRAND_GREEN } : undefined}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button variant={view === "week" ? "default" : "outline"} size="sm" onClick={() => setView("week")}>Week</Button>
          <Button variant={view === "month" ? "default" : "outline"} size="sm" onClick={() => setView("month")}>Month</Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sessions in this view.</p>
            ) : (
              filtered.map((s: Record<string, unknown>) => (
                <div
                  key={String(s.bookingId)}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="font-medium">{s.patientName ?? "Guest"}</p>
                    <p className="text-sm text-muted-foreground">
                      {String(s.date)} {String(s.startTime)} · {(s.sessionType as string) || "follow-up"}
                    </p>
                    <span className="text-xs text-muted-foreground">{String(s.status)}</span>
                  </div>
                  <div className="flex gap-1">
                    {canJoin(String(s.date), String(s.startTime)) && s.status !== "completed" && s.sessionId && (
                      <Button asChild size="sm" style={{ backgroundColor: BRAND_GREEN }}>
                        <Link href={`/therapist/join?sessionId=${s.sessionId}`}>Join</Link>
                      </Button>
                    )}
                    {s.status === "completed" && s.sessionId && (
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/therapist/sessions/${s.sessionId}/post-session`}>View notes</Link>
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setSelectedSession(s)}>Details</Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Button asChild className="min-h-[48px]" variant="outline">
            <Link href="/therapist/dashboard">Back to dashboard</Link>
          </Button>
        </div>
      </div>

      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setSelectedSession(null)}>
          <Card className="max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Session details</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => setSelectedSession(null)}>Close</Button>
            </CardHeader>
            <CardContent className="space-y-2">
              <p><strong>Patient:</strong> {String(selectedSession.patientName)}</p>
              <p><strong>Date:</strong> {String(selectedSession.date)}</p>
              <p><strong>Time:</strong> {String(selectedSession.startTime)}</p>
              <p><strong>Type:</strong> {String(selectedSession.sessionType)}</p>
              <p><strong>Status:</strong> {String(selectedSession.status)}</p>
              {selectedSession.sessionId && (
                <div className="flex gap-2 pt-2">
                  {canJoin(String(selectedSession.date), String(selectedSession.startTime)) && selectedSession.status !== "completed" && (
                    <Button asChild size="sm" style={{ backgroundColor: BRAND_GREEN }}>
                      <Link href={`/therapist/join?sessionId=${selectedSession.sessionId}`}>Join</Link>
                    </Button>
                  )}
                  {selectedSession.status === "completed" && (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/therapist/sessions/${selectedSession.sessionId}/post-session`}>View notes</Link>
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
