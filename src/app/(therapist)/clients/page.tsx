"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function useTherapistClients(page: number, search: string) {
  return useQuery({
    queryKey: ["therapist-clients", page, search],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      const res = await apiFetch(`/api/therapist/clients?${params}`, { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
  });
}

export default function TherapistClientsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useTherapistClients(page, search);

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
        <p className="text-destructive">Failed to load clients.</p>
      </div>
    );
  }

  const clients = (data?.clients ?? []) as Array<Record<string, unknown>>;
  const total = Number(data?.total ?? 0);
  const limit = Number(data?.limit ?? 20);
  const guestsCount = Number(data?.guestsCount ?? 0);

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-xl font-semibold">Clients</h1>
        <Input
          placeholder="Search by name or email"
          className="min-h-[48px]"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Registered clients</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {clients.length === 0 ? (
              <p className="text-sm text-muted-foreground">No clients yet.</p>
            ) : (
              clients.map((c: Record<string, unknown>) => (
                <div key={String(c.clientId)} className="flex items-center justify-between rounded-lg border p-3">
                  <div>
                    <p className="font-medium">{c.name ?? "—"}</p>
                    <p className="text-sm text-muted-foreground">
                      {c.totalSessions ?? 0} sessions · Last: {c.lastSessionDate ? String(c.lastSessionDate).slice(0, 10) : "—"}
                    </p>
                    {c.nextSessionDate && (
                      <p className="text-xs text-muted-foreground">Next: {String(c.nextSessionDate)}</p>
                    )}
                  </div>
                  <Button asChild variant="outline" size="sm" className="min-h-[48px]">
                    <Link href={`/therapist/clients/${c.clientId}`}>View profile</Link>
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {guestsCount > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Guest sessions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{guestsCount} guest booking(s). View from session schedule.</p>
            </CardContent>
          </Card>
        )}

        {total > limit && (
          <div className="flex justify-center gap-2">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="outline" disabled={page * limit >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        )}

        <Button asChild variant="outline" className="min-h-[48px]">
          <Link href="/therapist/dashboard">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
