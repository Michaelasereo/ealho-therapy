"use client";

import Image from "next/image";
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

export default function PatientDashboardPage() {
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
  const nextSession = upcoming[0];

  return (
    <div className="min-h-screen bg-background p-4 pb-24 max-w-[375px] mx-auto md:max-w-none">
      <h1 className="text-xl font-semibold mb-4">Welcome, {data?.firstName ?? "there"}</h1>

      {nextSession && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">Next session</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              {nextSession.therapistPhoto ? (
                <Image src={String(nextSession.therapistPhoto)} alt="" width={48} height={48} className="rounded-full object-cover" />
              ) : (
                <div className="h-12 w-12 rounded-full bg-muted" />
              )}
              <div>
                <p className="font-medium">{nextSession.therapistName ?? "Therapist"}</p>
                <p className="text-sm text-muted-foreground">
                  {String(nextSession.date)} · {String(nextSession.startTime)}
                </p>
              </div>
            </div>
            {canJoin(String(nextSession.date), String(nextSession.startTime)) && nextSession.sessionId && (
              <Button asChild className="w-full min-h-[48px]" style={{ backgroundColor: BRAND_GREEN }}>
                <Link href={`/sessions/${nextSession.sessionId}/join`}>Join Session</Link>
              </Button>
            )}
            <p className="text-xs text-muted-foreground">
              <a href="#" className="underline">Add to calendar</a>
            </p>
          </CardContent>
        </Card>
      )}

      <Button asChild className="w-full min-h-[48px] mb-6" style={{ backgroundColor: BRAND_GREEN }}>
        <Link href="/book">Book a session</Link>
      </Button>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent sessions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recent sessions.</p>
          ) : (
            recent.map((s: Record<string, unknown>) => (
              <div key={String(s.bookingId)} className="flex justify-between text-sm py-2 border-b">
                <span>{s.therapistName} · {s.date ? String(s.date).slice(0, 10) : ""}</span>
                {s.status === "completed" && s.sessionId && (
                  <Link href={`/sessions/${s.sessionId}/feedback`} className="font-medium" style={{ color: BRAND_GREEN }}>Leave feedback</Link>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
