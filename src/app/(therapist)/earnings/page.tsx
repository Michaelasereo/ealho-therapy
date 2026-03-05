"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

function useTherapistEarnings() {
  return useQuery({
    queryKey: ["therapist-earnings"],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const res = await apiFetch("/api/therapist/earnings", { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
  });
}

export default function TherapistEarningsPage() {
  const { data, isLoading, error } = useTherapistEarnings();

  if (isLoading || error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        {error ? <p className="text-destructive">Failed to load earnings.</p> : <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />}
      </div>
    );
  }

  const perSession = (data.perSession ?? []) as Array<Record<string, unknown>>;

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-2xl space-y-6">
        <h1 className="text-xl font-semibold">Earnings</h1>
        <div className="grid grid-cols-2 gap-3">
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">₦{(data.earningsThisMonth ?? 0).toLocaleString("en-NG")}</p>
              <p className="text-xs text-muted-foreground">This month</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">₦{(data.earningsAllTime ?? 0).toLocaleString("en-NG")}</p>
              <p className="text-xs text-muted-foreground">All time</p>
            </CardContent>
          </Card>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Earnings per session</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {perSession.length === 0 ? (
                <p className="text-sm text-muted-foreground">No sessions yet.</p>
              ) : (
                perSession.slice(0, 50).map((s: Record<string, unknown>, i: number) => (
                  <div key={i} className="flex justify-between text-sm border-b pb-2">
                    <span>{String(s.date)} · {String(s.patientName)} · {String(s.sessionType)}</span>
                    <span>₦{Number(s.amount).toLocaleString("en-NG")}</span>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
        <Button asChild variant="outline" className="min-h-[48px]">
          <Link href="/therapist/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
