"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const BRAND_GREEN = "#1A7A4A";

function usePatientDashboard() {
  return useQuery({
    queryKey: ["patient-dashboard"],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const res = await apiFetch("/api/patient/dashboard", { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
  });
}

function canJoin(dateStr: string, startTime: string): boolean {
  const d = new Date(dateStr + "T" + (startTime || "00:00"));
  const now = new Date();
  const tenMins = new Date(d.getTime() - 10 * 60 * 1000);
  return now >= tenMins && now <= new Date(d.getTime() + 2 * 60 * 60 * 1000);
}

export default function PatientSessionsPage() {
  const { data, isLoading, error } = usePatientDashboard();

  if (isLoading && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p className="text-destructive">Failed to load.</p>
      </div>
    );
  }

  const upcoming = (data?.upcomingSessions ?? []) as Array<Record<string, unknown>>;
  const recent = (data?.recentSessions ?? []) as Array<Record<string, unknown>>;

  return (
    <div className="min-h-screen bg-background p-4 pb-24 max-w-[375px] mx-auto md:max-w-none">
      <h1 className="text-xl font-semibold mb-4">Sessions</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Upcoming</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming sessions.</p>
          ) : (
            upcoming.map((s: Record<string, unknown>) => (
              <div key={String(s.bookingId)} className="rounded-lg border p-3">
                <p className="font-medium">{s.therapistName}</p>
                <p className="text-sm text-muted-foreground">{String(s.date)} · {String(s.startTime)}</p>
                <span className="text-xs text-muted-foreground">{String(s.status)}</span>
                {canJoin(String(s.date), String(s.startTime)) && s.sessionId && (
                  <Button asChild size="sm" className="mt-2 min-h-[48px] w-full" style={{ backgroundColor: BRAND_GREEN }}>
                    <Link href={`/sessions/${s.sessionId}/join`}>Join</Link>
                  </Button>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Past sessions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No past sessions.</p>
          ) : (
            recent.map((s: Record<string, unknown>) => (
              <div key={String(s.bookingId)} className="flex justify-between items-center py-2 border-b">
                <span className="text-sm">{s.therapistName} · {s.date ? String(s.date).slice(0, 10) : ""}</span>
                {s.sessionId && (
                  <Link href={`/sessions/${s.sessionId}/feedback`} className="text-sm font-medium" style={{ color: BRAND_GREEN }}>Leave feedback</Link>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
