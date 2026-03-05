"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";

const MONTH_NAMES = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

type Override = {
  id: string;
  date: string;
  is_blocked: boolean;
  start_time: string | null;
  end_time: string | null;
  reason: string | null;
};

export function DateOverrideManager({
  therapistId,
  overrides,
  onChanged,
}: {
  therapistId: string;
  overrides: Override[];
  onChanged?: () => void;
}) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [blockDay, setBlockDay] = useState(false);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startPad = (firstDay.getDay() + 6) % 7;
  const daysInMonth = lastDay.getDate();

  const overrideByDate = new Map(overrides.map((o) => [o.date, o]));

  const handleAddOverride = async () => {
    if (!selectedDate) return;
    setError(null);
    setSubmitting(true);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        setError("Not signed in");
        return;
      }
      const body = blockDay
        ? { date: selectedDate, is_blocked: true }
        : {
            date: selectedDate,
            is_blocked: false,
            start_time: startTime,
            end_time: endTime,
            reason: reason || null,
          };
      const res = await apiFetch("/api/availability/overrides", {
        method: "POST",
        body: JSON.stringify(body),
        token,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError((err as { error?: string }).error ?? "Failed to add override");
        return;
      }
      setSelectedDate(null);
      onChanged?.();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (overrideId: string) => {
    setError(null);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) return;
      const res = await apiFetch(`/api/availability/overrides/${overrideId}`, {
        method: "DELETE",
        token,
      });
      if (res.ok) onChanged?.();
    } catch {
      setError("Failed to delete");
    }
  };

  const dateStr = (d: number) => {
    const day = new Date(year, month, d);
    return day.toISOString().slice(0, 10);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Date overrides</CardTitle>
        <CardDescription>Block a day or add extra availability. Current month.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div>
          <p className="mb-2 text-sm font-medium">{MONTH_NAMES[month]} {year}</p>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="font-medium text-muted-foreground">{d}</div>
            ))}
            {Array.from({ length: startPad }, (_, i) => (
              <div key={`pad-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = i + 1;
              const ds = dateStr(d);
              const ov = overrideByDate.get(ds);
              const isPast = new Date(ds) < new Date(today.toISOString().slice(0, 10));
              const isSelected = selectedDate === ds;
              return (
                <button
                  key={d}
                  type="button"
                  disabled={isPast}
                  onClick={() => setSelectedDate(ds)}
                  className={`min-h-[48px] rounded-md border text-sm transition-colors disabled:opacity-50 ${
                    isPast ? "cursor-not-allowed bg-muted" : "hover:bg-accent"
                  } ${ov ? "border-primary bg-primary/10" : ""} ${isSelected ? "ring-2 ring-primary" : ""}`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </div>
        {selectedDate && (
          <div className="space-y-4 rounded-lg border p-4">
            <p className="font-medium">Override for {selectedDate}</p>
            <label className="flex min-h-[48px] cursor-pointer items-center gap-2">
              <input
                type="radio"
                checked={blockDay}
                onChange={() => setBlockDay(true)}
                className="h-4 w-4"
              />
              Block this day
            </label>
            <label className="flex min-h-[48px] cursor-pointer items-center gap-2">
              <input
                type="radio"
                checked={!blockDay}
                onChange={() => setBlockDay(false)}
                className="h-4 w-4"
              />
              Add extra availability
            </label>
            {!blockDay && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Start (WAT)</Label>
                  <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>End (WAT)</Label>
                  <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label>Reason (optional)</Label>
                  <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Holiday" />
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <Button type="button" onClick={handleAddOverride} disabled={submitting} className="min-h-[48px]">
                {submitting ? "Adding…" : "Add override"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setSelectedDate(null)} className="min-h-[48px]">
                Cancel
              </Button>
            </div>
          </div>
        )}
        <div>
          <p className="mb-2 text-sm font-medium">Existing overrides</p>
          <ul className="space-y-2">
            {overrides.map((o) => (
              <li key={o.id} className="flex min-h-[48px] items-center justify-between rounded-md border px-3 py-2 text-sm">
                <span>
                  {o.date} — {o.is_blocked ? "Blocked" : `${o.start_time}–${o.end_time}`}
                </span>
                <Button type="button" variant="destructive" size="sm" onClick={() => handleDelete(o.id)}>
                  Delete
                </Button>
              </li>
            ))}
            {overrides.length === 0 && <p className="text-muted-foreground">None</p>}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
