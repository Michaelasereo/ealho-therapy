"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useBookingStore } from "@/stores/bookingStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

const REASONS = [
  "Anxiety",
  "Depression",
  "Relationship issues",
  "Work stress",
  "Grief",
  "General wellbeing",
  "Other",
];

const schema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Valid email required"),
  phone: z.string().min(10, "Valid Nigerian phone required"),
  reason: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";
const BRAND_GREEN = "#1A7A4A";

declare global {
  interface Window {
    PaystackPop?: { setup: (opts: Record<string, unknown>) => { onComplete: (fn: () => void) => void; onCancel?: (fn: () => void) => void } };
  }
}

export default function BookConfirmPage() {
  const router = useRouter();
  const {
    selectedTherapist,
    selectedDate,
    selectedSlot,
    setGuestDetails,
    setConsentConfirmed,
    setConsentTimestamp,
    setBookingId,
    setPaystackReference,
    consentConfirmed,
    consentTimestamp,
  } = useBookingStore();

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [payReady, setPayReady] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { fullName: "", email: "", phone: "", reason: "" },
  });

  const therapist = selectedTherapist as { fullName?: string; profilePhoto?: string | null; sessionRate?: string; sessionDuration?: number } | null;
  const rateNum = therapist ? Number(therapist.sessionRate) : 0;
  const amount = isNaN(rateNum) ? 0 : rateNum;
  const displayRate = `₦${amount.toLocaleString("en-NG")}`;

  useEffect(() => {
    if (!selectedTherapist || !selectedDate || !selectedSlot) {
      router.replace("/book");
      return;
    }
  }, [selectedTherapist, selectedDate, selectedSlot, router]);

  const handleConsentChange = (checked: boolean) => {
    setConsentConfirmed(checked);
    if (checked) setConsentTimestamp(new Date());
    else setConsentTimestamp(null);
  };

  const onValidateAndPay = form.handleSubmit(async (data) => {
    setError(null);
    setSubmitting(true);
    setGuestDetails({
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      reason: data.reason,
    });
    try {
      const res = await fetch(`${API_BASE}/api/bookings/create-guest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          therapistId: (selectedTherapist as { id?: string })?.id,
          date: selectedDate,
          startTime: selectedSlot,
          guestName: data.fullName,
          guestEmail: data.email,
          guestPhone: data.phone,
          sessionType: "followup",
          consentConfirmed,
          consentTimestamp: consentTimestamp?.toISOString(),
          reason: data.reason || null,
        }),
      });
      const json = await res.json();
      const payload = json.data ?? json;
      if (!res.ok) {
        setError(payload.error ?? json.error ?? "Failed to create booking");
        return;
      }
      const bookingId = payload.bookingId;
      const paystackReference = payload.paystackReference;
      setBookingId(bookingId);
      setPaystackReference(paystackReference);
      const pk = process.env.NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY;
      if (!pk) {
        setError("Payment not configured");
        return;
      }
      if (window.PaystackPop) {
        window.PaystackPop.setup({
          key: pk,
          email: data.email,
          amount: amount * 100,
          reference: paystackReference,
          onClose: () => setSubmitting(false),
          callback: async () => {
            try {
              const confirmRes = await fetch(`${API_BASE}/api/bookings/confirm`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ bookingId, paystackReference }),
              });
              const confirmJson = await confirmRes.json();
              const confirmData = confirmJson.data ?? confirmJson;
              if (confirmRes.ok) {
                router.push("/book/success");
              } else {
                setError(confirmData.error ?? "Confirmation failed");
              }
            } catch {
              setError("Confirmation failed");
            } finally {
              setSubmitting(false);
            }
          },
        });
      } else {
        window.location.href = `https://checkout.paystack.com/?reference=${paystackReference}`;
        setSubmitting(false);
      }
    } catch {
      setError("Something went wrong");
      setSubmitting(false);
    }
  });

  if (!selectedTherapist || !selectedDate || !selectedSlot) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-[375px] space-y-6">
        <h1 className="text-xl font-semibold">Confirm booking</h1>

        {/* Section 1 — Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Booking summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              {therapist?.profilePhoto ? (
                <Image
                  src={therapist.profilePhoto}
                  alt=""
                  width={48}
                  height={48}
                  className="rounded-full object-cover"
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-muted" />
              )}
              <div>
                <p className="font-medium">{therapist?.fullName}</p>
                <p className="text-sm text-muted-foreground">
                  {selectedDate} · {selectedSlot} · {therapist?.sessionDuration ?? 60} min
                </p>
                <p className="text-sm font-medium">{displayRate}</p>
              </div>
            </div>
            <Button variant="outline" className="h-12 w-full" asChild>
              <Link href={`/book/${(selectedTherapist as { id?: string })?.id}`}>Edit</Link>
            </Button>
          </CardContent>
        </Card>

        {/* Section 2 — Guest form */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Your details</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <div className="space-y-2">
                <Label htmlFor="fullName">Full name</Label>
                <Input
                  id="fullName"
                  className="min-h-[48px]"
                  {...form.register("fullName")}
                  aria-invalid={!!form.formState.errors.fullName}
                />
                {form.formState.errors.fullName && (
                  <p className="text-sm text-destructive">{form.formState.errors.fullName.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  className="min-h-[48px]"
                  {...form.register("email")}
                  aria-invalid={!!form.formState.errors.email}
                />
                {form.formState.errors.email && (
                  <p className="text-sm text-destructive">{form.formState.errors.email.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone (e.g. 08012345678)</Label>
                <Input
                  id="phone"
                  type="tel"
                  className="min-h-[48px]"
                  {...form.register("phone")}
                  aria-invalid={!!form.formState.errors.phone}
                />
                {form.formState.errors.phone && (
                  <p className="text-sm text-destructive">{form.formState.errors.phone.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="reason">Reason for booking (optional)</Label>
                <select
                  id="reason"
                  className="flex h-12 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                  {...form.register("reason")}
                >
                  <option value="">Select…</option>
                  {REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Section 3 — Consent + Pay */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Consent & payment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex min-h-[48px] cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => handleConsentChange(e.target.checked)}
                className="mt-1.5 h-5 w-5 shrink-0 rounded border-input"
              />
              <span className="text-sm">
                I consent to this session being recorded for AI note generation. The recording is
                processed immediately and deleted after notes are created. Only the session notes
                are stored, never the recording.
              </span>
            </label>
            <Button
              className="h-12 min-h-[48px] w-full"
              style={{ backgroundColor: BRAND_GREEN }}
              disabled={!consentConfirmed || submitting}
              onClick={onValidateAndPay}
            >
              {submitting ? "Processing…" : `Pay ${displayRate} NGN`}
            </Button>
          </CardContent>
        </Card>
      </div>
      <script src="https://js.paystack.co/v1/inline.js" async />
    </div>
  );
}
