"use client";

import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const BRAND_GREEN = "#1A7A4A";

function useAdminTherapists(status: string | null) {
  return useQuery({
    queryKey: ["admin-therapists", status],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const params = status ? `?status=${encodeURIComponent(status)}` : "";
      const res = await apiFetch(`/api/admin/therapists${params}`, { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
  });
}

export default function AdminTherapistsPage() {
  const searchParams = useSearchParams();
  const filter = searchParams.get("filter") || searchParams.get("status");
  const { data, isLoading, error } = useAdminTherapists(filter);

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
        <p className="text-destructive">Failed to load therapists.</p>
      </div>
    );
  }

  const therapists = (data?.therapists ?? []) as Array<Record<string, unknown>>;

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-4xl space-y-4">
        <Link href="/admin/dashboard" className="text-sm text-muted-foreground hover:underline">← Dashboard</Link>
        <h1 className="text-xl font-semibold">Therapist management</h1>
        <div className="flex flex-wrap gap-2">
          {["pending", "approved", "rejected", "suspended"].map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              size="sm"
              className="min-h-[48px]"
              style={filter === f ? { backgroundColor: BRAND_GREEN } : undefined}
              asChild
            >
              <Link href={`/admin/therapists?filter=${f}`}>{f}</Link>
            </Button>
          ))}
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Therapists</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {therapists.length === 0 ? (
                <p className="text-sm text-muted-foreground">No therapists found.</p>
              ) : (
                therapists.map((t: Record<string, unknown>) => (
                  <div key={String(t.therapistId)} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                    <div>
                      <p className="font-medium">{t.fullName}</p>
                      <p className="text-muted-foreground">{(t.specializations as string[])?.join(", ") ?? "—"}</p>
                      <p className="text-xs">Sessions: {Number(t.sessionsCount ?? 0)} · Joined: {t.joinedAt ? String(t.joinedAt).slice(0, 10) : "—"}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded px-2 py-0.5 text-xs capitalize bg-muted">{String(t.status)}</span>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/admin/therapists/${t.therapistId}`}>View</Link>
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
