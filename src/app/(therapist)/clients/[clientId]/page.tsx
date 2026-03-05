"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function useClientProfile(clientId: string | null) {
  return useQuery({
    queryKey: ["therapist-client", clientId],
    queryFn: async () => {
      if (!clientId) throw new Error("No client");
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const res = await apiFetch(`/api/therapist/clients/${clientId}`, { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
    enabled: !!clientId,
  });
}

export default function TherapistClientProfilePage() {
  const params = useParams();
  const clientId = params.clientId as string;
  const { data, isLoading, error } = useClientProfile(clientId);

  if (isLoading || error || !data) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        {error ? <p className="text-destructive">Failed to load client.</p> : <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />}
      </div>
    );
  }

  const history = (data.sessionHistory ?? []) as Array<Record<string, unknown>>;

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-2xl space-y-6">
        <Link href="/therapist/clients" className="text-sm font-medium text-muted-foreground hover:underline">← Back to clients</Link>
        <h1 className="text-xl font-semibold">Client profile</h1>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Biodata</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><strong>Name:</strong> {data.fullName ?? "—"}</p>
            <p><strong>Email:</strong> {data.email ?? "—"}</p>
            <p><strong>Phone:</strong> {data.phone ?? "—"}</p>
            <p><strong>Gender:</strong> {data.gender ?? "—"}</p>
            <p><strong>Occupation:</strong> {data.occupation ?? "—"}</p>
            <p><strong>Date of birth:</strong> {data.dateOfBirth ? String(data.dateOfBirth).slice(0, 10) : "—"}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Session history</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {history.length === 0 ? (
              <p className="text-sm text-muted-foreground">No sessions yet.</p>
            ) : (
              history.map((s: Record<string, unknown>) => (
                <div key={String(s.sessionId)} className="flex items-center justify-between rounded border p-2 text-sm">
                  <span>Session {String(s.sessionNumber)} · {s.date ? String(s.date).slice(0, 10) : "—"} · {String(s.status)}</span>
                  {s.notesGenerated && (
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/therapist/sessions/${s.sessionId}/post-session`}>View notes</Link>
                    </Button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Button asChild className="min-h-[48px] w-full">
          <Link href="/therapist/availability">Schedule next session</Link>
        </Button>
      </div>
    </div>
  );
}
