"use client";

import Link from "next/link";
import { useBookingStore } from "@/stores/bookingStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const BRAND_GREEN = "#1A7A4A";

export default function BookSuccessPage() {
  const { selectedTherapist, selectedDate, selectedSlot, clearBooking } = useBookingStore();
  const therapist = selectedTherapist as { fullName?: string } | null;

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-[375px] space-y-6">
        <Card>
          <CardHeader>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-2xl text-green-600">
              ✓
            </div>
            <CardTitle className="text-center">Booking confirmed</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-center text-muted-foreground">
              Your session has been confirmed.
            </p>
            <div className="rounded-lg border bg-muted/50 p-4 text-sm">
              <p><strong>Therapist:</strong> {therapist?.fullName ?? "—"}</p>
              <p><strong>Date:</strong> {selectedDate ?? "—"}</p>
              <p><strong>Time:</strong> {selectedSlot ?? "—"} WAT</p>
            </div>
            <p className="text-center text-sm font-medium">
              Check your WhatsApp for your session link.
            </p>
            <p className="text-center text-sm text-muted-foreground">
              We’ve also sent the link to your email.
            </p>
            <div className="flex flex-col gap-2 pt-4">
              <Button
                asChild
                variant="outline"
                className="min-h-[48px]"
              >
                <Link href="/book" onClick={() => clearBooking()}>
                  Book another session
                </Link>
              </Button>
              <p className="text-center text-sm text-muted-foreground">
                <Link href="/signup" className="text-primary underline underline-offset-2">
                  Create an account
                </Link>{" "}
                to view history and rebook faster.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
