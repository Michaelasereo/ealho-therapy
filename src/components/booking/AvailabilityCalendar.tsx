"use client";

import { useState, useCallback } from "react";
import { SlotPicker } from "./SlotPicker";

const DAY_NAMES = "Sun Mon Tue Wed Thu Fri Sat".split(" ");
const MONTH_NAMES = "January February March April May June July August September October November December".split(" ");

const BRAND_GREEN = "#1A7A4A";

export function AvailabilityCalendar({
  therapistId,
  onSelectSlot,
  selectedDate,
  selectedSlot,
}: {
  therapistId: string;
  onSelectSlot: (date: string, slot: string) => void;
  selectedDate: string | null;
  selectedSlot: string | null;
}) {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [slotsByDate, setSlotsByDate] = useState<Record<string, string[]>>({});
  const [loadingDate, setLoadingDate] = useState<string | null>(null);
  const [expandedDate, setExpandedDate] = useState<string | null>(selectedDate);

  const todayStr = new Date().toISOString().slice(0, 10);

  const fetchSlots = useCallback(
    async (date: string) => {
      if (new Date(date) < new Date(todayStr)) return;
      setLoadingDate(date);
      try {
        const base = process.env.NEXT_PUBLIC_API_URL ?? "";
        const res = await fetch(`${base}/api/availability/${therapistId}/slots?date=${date}`);
        const json = await res.json();
        const data = json.data ?? json;
        const slots = Array.isArray(data.slots) ? data.slots : [];
        setSlotsByDate((prev) => ({ ...prev, [date]: slots }));
      } finally {
        setLoadingDate(null);
      }
    },
    [therapistId, todayStr]
  );

  const handleDayClick = (dateStr: string) => {
    if (dateStr < todayStr) return;
    const slots = slotsByDate[dateStr];
    if (slots === undefined) {
      fetchSlots(dateStr);
      setExpandedDate(dateStr);
    } else {
      setExpandedDate((prev) => (prev === dateStr ? null : dateStr));
        }
  };

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startPad = (firstDay.getDay() + 7) % 7;
  const daysInMonth = lastDay.getDate();

  const dateStr = (d: number) => {
    const day = new Date(year, month, d);
    return day.toISOString().slice(0, 10);
  };

  const prevMonth = () => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1));
  const nextMonth = () => setCurrentMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1));

  return (
    <div className="w-full max-w-[375px] space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={prevMonth}
          className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-md border hover:bg-accent"
          aria-label="Previous month"
        >
          ←
        </button>
        <span className="text-sm font-medium">
          {MONTH_NAMES[month]} {year}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-md border hover:bg-accent"
          aria-label="Next month"
        >
          →
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
        {DAY_NAMES.map((d) => (
          <div key={d} className="min-h-[32px] font-medium">
            {d}
          </div>
        ))}
        {Array.from({ length: startPad }, (_, i) => (
          <div key={`pad-${i}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const d = i + 1;
          const ds = dateStr(d);
          const isPast = ds < todayStr;
          const hasSlots = slotsByDate[ds] !== undefined;
          const count = hasSlots ? (slotsByDate[ds]?.length ?? 0) : null;
          const isAvailable = !isPast && hasSlots && (count ?? 0) > 0;
          const isSelected = expandedDate === ds;
          return (
            <button
              key={d}
              type="button"
              disabled={isPast}
              onClick={() => handleDayClick(ds)}
              className="flex min-h-[48px] min-w-[48px] flex-col items-center justify-center rounded-md border text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                backgroundColor: isPast ? "var(--muted)" : isAvailable ? BRAND_GREEN : undefined,
                color: isAvailable ? "white" : undefined,
                borderColor: isSelected ? "var(--ring)" : undefined,
                boxShadow: isSelected ? "0 0 0 2px var(--ring)" : undefined,
              }}
            >
              <span>{d}</span>
              {hasSlots && count !== null && !isPast && (
                <span className="text-[10px] opacity-90">{count} slots</span>
              )}
            </button>
          );
        })}
      </div>
      {expandedDate && (
        <div className="rounded-lg border p-4">
          <p className="mb-3 text-sm font-medium">
            {expandedDate} — Choose a time (WAT)
          </p>
          {loadingDate === expandedDate ? (
            <div className="space-y-2">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
              ))}
            </div>
          ) : (
            <SlotPicker
              slots={slotsByDate[expandedDate] ?? []}
              loading={loadingDate === expandedDate}
              selectedSlot={selectedDate === expandedDate ? selectedSlot : null}
              onSelect={(slot) => onSelectSlot(expandedDate, slot)}
            />
          )}
        </div>
      )}
    </div>
  );
}
