"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Image from "next/image";
import { AvailabilityCalendar } from "@/components/booking/AvailabilityCalendar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useBookingStore } from "@/stores/bookingStore";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

interface Therapist {
  id: string;
  fullName: string;
  bio: string | null;
  specializations: string[];
  qualifications: string[];
  sessionRate: string;
  sessionDuration: number;
  profilePhoto: string | null;
}

export default function BookTherapistPage() {
  const params = useParams();
  const router = useRouter();
  const therapistId = params.therapistId as string;
  const {
    selectedDate,
    selectedSlot,
    setSelectedTherapistId,
    setSelectedTherapist,
    setSelectedDate,
    setSelectedSlot,
  } = useBookingStore();

  const [therapist, setTherapist] = useState<Therapist | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!therapistId) return;
    Promise.all([
      fetch(`${API_BASE}/api/therapists`).then((r) => r.json()),
      fetch(`${API_BASE}/api/availability/${therapistId}`).then((r) => r.json()),
    ])
      .then(([listRes, _availRes]) => {
        const data = listRes.data ?? listRes;
        const list = data.therapists ?? [];
        const t = list.find((x: { id: string }) => x.id === therapistId);
        if (t) setTherapist(t);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [therapistId]);

  useEffect(() => {
    if (therapist) {
      setSelectedTherapistId(therapist.id);
      setSelectedTherapist(therapist);
    }
  }, [therapist, setSelectedTherapistId, setSelectedTherapist]);

  const handleSelectSlot = (date: string, slot: string) => {
    setSelectedDate(date);
    setSelectedSlot(slot);
  };

  const handleContinue = () => {
    if (selectedDate && selectedSlot) router.push("/book/confirm");
  };

  const rateNum = therapist ? Number(therapist.sessionRate) : 0;
  const displayRate = isNaN(rateNum) ? therapist?.sessionRate : `₦${rateNum.toLocaleString("en-NG")}`;

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="mx-auto max-w-[375px] space-y-4">
          <div className="h-64 animate-pulse rounded-lg bg-muted" />
          <div className="h-8 w-48 animate-pulse rounded bg-muted" />
          <div className="h-24 w-full animate-pulse rounded bg-muted" />
        </div>
      </div>
    );
  }

  if (!therapist) {
    return (
      <div className="min-h-screen bg-background p-4">
        <div className="mx-auto max-w-[375px]">
          <p className="text-muted-foreground">Therapist not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-[375px] space-y-6">
        <Card>
          <CardHeader className="p-0">
            <div className="relative h-56 w-full bg-muted">
              {therapist.profilePhoto ? (
                <Image
                  src={therapist.profilePhoto}
                  alt={therapist.fullName}
                  fill
                  className="object-cover"
                  sizes="375px"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  No photo
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-3 p-4">
            <h1 className="text-xl font-semibold">{therapist.fullName}</h1>
            {therapist.specializations?.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {therapist.specializations.map((s) => (
                  <span key={s} className="rounded-full bg-muted px-2 py-0.5 text-xs">
                    {s}
                  </span>
                ))}
              </div>
            )}
            {therapist.bio && (
              <p className="text-sm text-muted-foreground">{therapist.bio}</p>
            )}
            <p className="text-sm font-medium">
              {displayRate} · {therapist.sessionDuration} min session
            </p>
            {Array.isArray(therapist.qualifications) && therapist.qualifications.length > 0 && (
              <ul className="list-inside list-disc text-sm text-muted-foreground">
                {therapist.qualifications.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div>
          <h2 className="mb-3 text-lg font-semibold">Select date and time (WAT)</h2>
          <AvailabilityCalendar
            therapistId={therapistId}
            onSelectSlot={handleSelectSlot}
            selectedDate={selectedDate}
            selectedSlot={selectedSlot}
          />
        </div>

        {selectedDate && selectedSlot && (
          <Button
            className="h-12 min-h-[48px] w-full"
            style={{ backgroundColor: "#1A7A4A" }}
            onClick={handleContinue}
          >
            Continue
          </Button>
        )}
      </div>
    </div>
  );
}
