"use client";

import { useEffect, useState, useMemo } from "react";
import { TherapistCard } from "@/components/booking/TherapistCard";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

interface Therapist {
  id: string;
  fullName: string;
  specializations: string[];
  sessionRate: string;
  sessionDuration: number;
  profilePhoto: string | null;
}

export default function BookPage() {
  const [therapists, setTherapists] = useState<Therapist[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch(`${API_BASE}/api/therapists`)
      .then((res) => res.json())
      .then((json) => {
        const data = json.data ?? json;
        setTherapists(Array.isArray(data.therapists) ? data.therapists : []);
      })
      .catch(() => setTherapists([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return therapists;
    const q = search.trim().toLowerCase();
    return therapists.filter(
      (t) =>
        t.fullName.toLowerCase().includes(q) ||
        (t.specializations || []).some((s) => s.toLowerCase().includes(q))
    );
  }, [therapists, search]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="mx-auto max-w-[375px] space-y-4">
          <h1 className="text-xl font-semibold">Book a session</h1>
          <div className="h-12 animate-pulse rounded-md bg-muted" />
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i}>
                <div className="h-48 animate-pulse bg-muted" />
                <CardContent className="space-y-2 p-4">
                  <div className="h-5 w-32 animate-pulse rounded bg-muted" />
                  <div className="h-4 w-full animate-pulse rounded bg-muted" />
                  <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                </CardContent>
                <div className="h-12 animate-pulse rounded-b-lg bg-muted" />
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-[375px] space-y-4">
        <h1 className="text-xl font-semibold">Book a session</h1>
        <div className="relative">
          <Input
            type="search"
            placeholder="Search by name or specialization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-12 min-h-[48px] pl-4"
            aria-label="Search therapists"
          />
        </div>
        {filtered.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              {therapists.length === 0
                ? "No therapists available at the moment."
                : "No therapists match your search."}
            </CardContent>
          </Card>
        ) : (
          <ul className="flex flex-col gap-4">
            {filtered.map((t) => (
              <li key={t.id}>
                <TherapistCard
                  id={t.id}
                  fullName={t.fullName}
                  specializations={t.specializations ?? []}
                  sessionRate={t.sessionRate}
                  sessionDuration={t.sessionDuration}
                  profilePhoto={t.profilePhoto}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
