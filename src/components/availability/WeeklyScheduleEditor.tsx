"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";

const DAYS = [
  { value: 0, label: "Monday" },
  { value: 1, label: "Tuesday" },
  { value: 2, label: "Wednesday" },
  { value: 3, label: "Thursday" },
  { value: 4, label: "Friday" },
  { value: 5, label: "Saturday" },
  { value: 6, label: "Sunday" },
];

const schema = z.object({
  days: z.array(
    z.object({
      day_of_week: z.number(),
      start_time: z.string().regex(/^\d{2}:\d{2}$/),
      end_time: z.string().regex(/^\d{2}:\d{2}$/),
      session_duration_minutes: z.number(),
      buffer_minutes: z.number(),
      booking_window_weeks: z.number(),
      minimum_notice_hours: z.number(),
      is_active: z.boolean(),
    })
  ),
});

type FormData = z.infer<typeof schema>;

const defaultDay = {
  start_time: "09:00",
  end_time: "17:00",
  session_duration_minutes: 60,
  buffer_minutes: 0,
  booking_window_weeks: 4,
  minimum_notice_hours: 2,
  is_active: false,
};

export function WeeklyScheduleEditor({
  initialSchedule,
  onSaved,
}: {
  initialSchedule: Array<Record<string, unknown>>;
  onSaved?: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDays, setActiveDays] = useState<Set<number>>(() => {
    const set = new Set<number>();
    for (const row of initialSchedule) {
      const dow = row.day_of_week as number;
      if (dow !== undefined) set.add(dow);
    }
    return set;
  });

  const buildDefaultValues = (): FormData => {
    const days = DAYS.map((d) => {
      const existing = initialSchedule.find((r) => r.day_of_week === d.value);
      return {
        day_of_week: d.value,
        start_time: (existing?.start_time as string) ?? defaultDay.start_time,
        end_time: (existing?.end_time as string) ?? defaultDay.end_time,
        session_duration_minutes: (existing?.session_duration_minutes as number) ?? defaultDay.session_duration_minutes,
        buffer_minutes: (existing?.buffer_minutes as number) ?? defaultDay.buffer_minutes,
        booking_window_weeks: (existing?.booking_window_weeks as number) ?? defaultDay.booking_window_weeks,
        minimum_notice_hours: (existing?.minimum_notice_hours as number) ?? defaultDay.minimum_notice_hours,
        is_active: existing != null,
      };
    });
    return { days };
  };

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: buildDefaultValues(),
  });

  const toggleDay = (dayOfWeek: number) => {
    setActiveDays((prev) => {
      const next = new Set(prev);
      if (next.has(dayOfWeek)) next.delete(dayOfWeek);
      else next.add(dayOfWeek);
      form.setValue(
        `days.${dayOfWeek}.is_active`,
        next.has(dayOfWeek),
        { shouldValidate: true }
      );
      return next;
    });
  };

  const onSubmit = async (data: FormData) => {
    setError(null);
    setSaving(true);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) {
        setError("Not signed in");
        return;
      }
      const daysToSave = data.days
        .filter((d) => d.is_active)
        .map((d) => ({
          day_of_week: d.day_of_week,
          start_time: d.start_time,
          end_time: d.end_time,
          session_duration_minutes: d.session_duration_minutes,
          buffer_minutes: d.buffer_minutes,
          booking_window_weeks: d.booking_window_weeks,
          minimum_notice_hours: d.minimum_notice_hours,
          is_active: true,
        }));
      const res = await apiFetch("/api/availability/schedule", {
        method: "POST",
        body: JSON.stringify({ days: daysToSave }),
        token,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        setError((err as { error?: string }).error ?? "Failed to save");
        return;
      }
      onSaved?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly schedule</CardTitle>
        <CardDescription>Set your recurring availability. All times in WAT.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          {DAYS.map((day) => (
            <div key={day.value} className="space-y-2 rounded-lg border p-4">
              <div className="flex items-center gap-4">
                <label className="flex min-h-[48px] min-w-[48px] cursor-pointer items-center gap-2">
                  <input
                    type="checkbox"
                    checked={activeDays.has(day.value)}
                    onChange={() => toggleDay(day.value)}
                    className="h-5 w-5"
                  />
                  <span className="font-medium">{day.label}</span>
                </label>
              </div>
              {activeDays.has(day.value) && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Start (WAT)</Label>
                    <Input
                      type="time"
                      {...form.register(`days.${day.value}.start_time`)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End (WAT)</Label>
                    <Input
                      type="time"
                      {...form.register(`days.${day.value}.end_time`)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Session duration</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                      {...form.register(`days.${day.value}.session_duration_minutes`, { valueAsNumber: true })}
                    >
                      <option value={50}>50 min</option>
                      <option value={60}>60 min</option>
                      <option value={90}>90 min</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Buffer</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                      {...form.register(`days.${day.value}.buffer_minutes`, { valueAsNumber: true })}
                    >
                      <option value={0}>0 min</option>
                      <option value={10}>10 min</option>
                      <option value={15}>15 min</option>
                      <option value={30}>30 min</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Booking window</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                      {...form.register(`days.${day.value}.booking_window_weeks`, { valueAsNumber: true })}
                    >
                      <option value={1}>1 week</option>
                      <option value={2}>2 weeks</option>
                      <option value={4}>4 weeks</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Minimum notice</Label>
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm"
                      {...form.register(`days.${day.value}.minimum_notice_hours`, { valueAsNumber: true })}
                    >
                      <option value={2}>2 hours</option>
                      <option value={24}>24 hours</option>
                      <option value={48}>48 hours</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          ))}
          <Button type="submit" className="min-h-[48px]" disabled={saving}>
            {saving ? "Saving…" : "Save schedule"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
