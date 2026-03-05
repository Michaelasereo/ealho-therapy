"use client";

import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function AvailabilityPreview({
  therapistId,
  slotCountsByDate,
  loading,
}: {
  therapistId: string;
  slotCountsByDate: Array<{ date: string; count: number }>;
  loading?: boolean;
}) {
  const next7 = useMemo(() => {
    const out: Array<{ date: string; dayName: string; count: number }> = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      const dateStr = d.toISOString().slice(0, 10);
      const dayName = DAY_NAMES[d.getDay()];
      const count = slotCountsByDate.find((x) => x.date === dateStr)?.count ?? 0;
      out.push({ date: dateStr, dayName, count });
    }
    return out;
  }, [slotCountsByDate]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Next 7 days</CardTitle>
          <CardDescription>Loading…</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Next 7 days</CardTitle>
        <CardDescription>Slot counts to verify your schedule.</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {next7.map(({ date, dayName, count }) => (
            <li key={date} className="flex min-h-[48px] items-center justify-between rounded-md border px-3 py-2 text-sm">
              <span>
                {dayName} {date.slice(8)} — {count} slots available
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
