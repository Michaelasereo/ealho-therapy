"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function useAdminUsers(page: number, search: string) {
  return useQuery({
    queryKey: ["admin-users", page, search],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search.trim()) params.set("search", search.trim());
      const res = await apiFetch(`/api/admin/users?${params}`, { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
  });
}

export default function AdminUsersPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useAdminUsers(page, search);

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
        <p className="text-destructive">Failed to load users.</p>
      </div>
    );
  }

  const users = (data?.users ?? []) as Array<Record<string, unknown>>;
  const total = Number(data?.total ?? 0);
  const limit = Number(data?.limit ?? 20);

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-4xl space-y-4">
        <Link href="/admin/dashboard" className="text-sm text-muted-foreground hover:underline">← Dashboard</Link>
        <h1 className="text-xl font-semibold">User management</h1>
        <Input
          placeholder="Search by name or email"
          className="min-h-[48px] max-w-xs"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Registered patients</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {users.length === 0 ? (
                <p className="text-sm text-muted-foreground">No users found.</p>
              ) : (
                users.map((u: Record<string, unknown>) => (
                  <div key={String(u.patientId)} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                    <div>
                      <p className="font-medium">{u.fullName}</p>
                      <p className="text-muted-foreground">{u.email}</p>
                      <p className="text-xs">Phone: {u.phone ?? "—"} · Sessions: {Number(u.sessionsCount ?? 0)} · Joined: {u.joinedAt ? String(u.joinedAt).slice(0, 10) : "—"}</p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/admin/users/${u.patientId}`}>View profile</Link>
                    </Button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
        {total > limit && (
          <div className="flex gap-2">
            <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="outline" disabled={page * limit >= total} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        )}
      </div>
    </div>
  );
}
