"use client";

const BRAND_GREEN = "#1A7A4A";

export function SlotPicker({
  slots,
  loading,
  selectedSlot,
  onSelect,
}: {
  slots: string[];
  loading: boolean;
  selectedSlot: string | null;
  onSelect: (slot: string) => void;
}) {
  if (loading) {
    return (
      <div className="space-y-2">
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-12 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <p className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground">
        No available slots on this date. Please choose another day.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {slots.map((slot) => {
        const isSelected = selectedSlot === slot;
        return (
          <button
            key={slot}
            type="button"
            onClick={() => onSelect(slot)}
            className="flex min-h-[48px] w-full items-center justify-center rounded-md border text-sm font-medium transition-colors"
            style={{
              backgroundColor: isSelected ? BRAND_GREEN : undefined,
              color: isSelected ? "white" : undefined,
              borderColor: isSelected ? BRAND_GREEN : undefined,
            }}
          >
            {slot}
          </button>
        );
      })}
    </div>
  );
}
