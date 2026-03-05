"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { WeeklyScheduleEditor } from "@/components/availability/WeeklyScheduleEditor";
import { DateOverrideManager } from "@/components/availability/DateOverrideManager";
import { AvailabilityPreview } from "@/components/availability/AvailabilityPreview";

type ScheduleRow = Record<string, unknown>;
type OverrideRow = Record<string, unknown> & { id: string; date: string; is_blocked: boolean; start_time: string | null; end_time: string | null; reason: string | null };

export default function TherapistAvailabilityPage() {
  const [schedule, setSchedule] = useState<ScheduleRow[]>([]);
  const [overrides, setOverrides] = useState<OverrideRow[]>([]);
  const [therapistId, setTherapistId] = useState<string | null>(null);
  const [slotCounts, setSlotCounts] = useState<Array<{ date: string; count: number }>>([]);
  const [loading, setLoading] = useState(true);
  const [previewLoading, setPreviewLoading] = useState(false);

  const fetchMe = async () => {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await apiFetch("/api/availability/me", { token });
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const json = await res.json();
      const data = json.data ?? json;
      setTherapistId(data.therapist_id ?? null);
      setSchedule(Array.isArray(data.schedule) ? data.schedule : []);
      setOverrides(Array.isArray(data.overrides) ? data.overrides : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, []);

  useEffect(() => {
    if (!therapistId) return;
    setPreviewLoading(true);
    const today = new Date();
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      return d.toISOString().slice(0, 10);
    });
    Promise.all(
      dates.map((date) =>
        apiFetch(`/api/availability/${therapistId}/slots?date=${date}`).then((r) => r.json())
      )
    )
      .then((results) => {
        const counts = results.map((r, i) => ({
          date: dates[i],
          count: (r.data?.slots ?? r.slots ?? []).length,
        }));
        setSlotCounts(counts);
      })
      .finally(() => setPreviewLoading(false));
  }, [therapistId]);

  if (loading) {
    return (
      <div className="min-h-screen p-4 md:p-6">
        <div className="mx-auto max-w-2xl space-y-6">
          <p className="text-muted-foreground">Loading availability…</p>
        </div>
      </div>
    );
  }

  if (!therapistId) {
    return (
      <div className="min-h-screen p-4 md:p-6">
        <div className="mx-auto max-w-2xl">
          <p className="text-destructive">Therapist profile not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 md:p-6">
      <div className="mx-auto max-w-2xl space-y-8">
        <h1 className="text-2xl font-semibold">Availability</h1>
        <WeeklyScheduleEditor initialSchedule={schedule} onSaved={fetchMe} />
        <DateOverrideManager
          therapistId={therapistId}
          overrides={overrides}
          onChanged={fetchMe}
        />
        <AvailabilityPreview
          therapistId={therapistId}
          slotCountsByDate={slotCounts}
          loading={previewLoading}
        />
      </div>
    </div>
  );
}
