"use client";

import Image from "next/image";
import Link from "next/link";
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

function canJoinSession(dateStr: string, startTime: string): boolean {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [h, min] = (startTime || "0:0").split(":").map(Number);
  const start = new Date(y, m - 1, d, h, min);
  const now = new Date();
  const tenMinsBefore = new Date(start.getTime() - 10 * 60 * 1000);
  return now >= tenMinsBefore && now <= new Date(start.getTime() + 2 * 60 * 60 * 1000);
}

export default function TherapistDashboardPage() {
  const { data, isLoading, error } = useTherapistDashboard();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p className="text-destructive">Failed to load dashboard.</p>
      </div>
    );
  }

  const stats = data.stats ?? {};
  const todaySessions = data.todaySessions ?? [];
  const upcomingSessions = data.upcomingSessions ?? [];
  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          {data.therapistPhoto ? (
            <Image
              src={data.therapistPhoto}
              alt=""
              width={56}
              height={56}
              className="rounded-full object-cover"
            />
          ) : (
            <div className="h-14 w-14 rounded-full bg-muted" />
          )}
          <div>
            <h1 className="text-xl font-semibold">{data.therapistName ?? "Therapist"}</h1>
            <span
              className="inline-block rounded-full px-2 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: data.approvalStatus === "approved" ? "rgba(26, 122, 74, 0.2)" : "var(--muted)",
                color: data.approvalStatus === "approved" ? BRAND_GREEN : "var(--muted-foreground)",
              }}
            >
              {data.approvalStatus === "approved" ? "Approved" : data.approvalStatus}
            </span>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">{stats.sessionsToday ?? 0}</p>
              <p className="text-xs text-muted-foreground">Sessions today</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">{stats.sessionsThisWeek ?? 0}</p>
              <p className="text-xs text-muted-foreground">This week</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">{stats.totalClients ?? 0}</p>
              <p className="text-xs text-muted-foreground">Total clients</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">₦{(stats.earningsThisMonth ?? 0).toLocaleString("en-NG")}</p>
              <p className="text-xs text-muted-foreground">Earnings (month)</p>
            </CardContent>
          </Card>
        </div>

        {/* Today's sessions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Today&apos;s sessions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {todaySessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sessions today. Your schedule is clear.</p>
            ) : (
              todaySessions.map((s: Record<string, unknown>) => (
                <SessionCard key={String(s.bookingId)} session={s} dateStr={today} />
              ))
            )}
          </CardContent>
        </Card>

        {/* Upcoming */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Upcoming sessions</CardTitle>
            <Link href="/therapist/sessions" className="text-sm font-medium" style={{ color: BRAND_GREEN }}>
              View full schedule
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingSessions.length === 0 ? (
              <p className="text-sm text-muted-foreground">No upcoming sessions.</p>
            ) : (
              upcomingSessions.slice(0, 5).map((s: Record<string, unknown>) => (
                <SessionCard key={String(s.bookingId)} session={s} dateStr={String(s.date)} />
              ))
            )}
          </CardContent>
        </Card>

        {/* Pending actions */}
        {(data.pendingActions?.sessionsWithNotesReady ?? 0) > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pending actions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {data.pendingActions.sessionsWithNotesReady} session(s) with notes ready to review.
              </p>
              <Button asChild variant="outline" className="mt-2 min-h-[48px]">
                <Link href="/therapist/sessions">View sessions</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Quick links */}
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" className="min-h-[48px]">
            <Link href="/therapist/availability">Manage availability</Link>
          </Button>
          <Button asChild variant="outline" className="min-h-[48px]">
            <Link href="/therapist/clients">View all clients</Link>
          </Button>
          <Button asChild variant="outline" className="min-h-[48px]">
            <Link href="/therapist/earnings">View earnings</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function SessionCard({ session, dateStr }: { session: Record<string, unknown>; dateStr: string }) {
  const joinActive = canJoinSession(dateStr, String(session.startTime ?? ""));
  const completed = session.status === "completed";
  const sessionId = session.sessionId as string | undefined;

  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-medium">{session.patientName ?? "Guest"}</p>
          <p className="text-sm text-muted-foreground">
            {session.startTime} · {session.duration ?? 60} min · {(session.sessionType as string) || "follow-up"}
          </p>
          <span
            className="mt-1 inline-block rounded px-2 py-0.5 text-xs"
            style={{
              backgroundColor: completed ? "rgba(26, 122, 74, 0.2)" : "var(--muted)",
              color: completed ? BRAND_GREEN : "var(--muted-foreground)",
            }}
          >
            {String(session.status ?? "scheduled")}
          </span>
        </div>
        <div className="flex flex-col gap-1">
          {joinActive && !completed && sessionId && (
            <Button asChild size="sm" className="min-h-[40px]" style={{ backgroundColor: BRAND_GREEN }}>
              <Link href={`/therapist/join?sessionId=${sessionId}`}>Join Session</Link>
            </Button>
          )}
          {completed && sessionId && (
            <Button asChild size="sm" variant="outline" className="min-h-[40px]">
              <Link href={`/therapist/sessions/${sessionId}/post-session`}>View Notes</Link>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
