"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

export default function SessionFeedbackPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;
  const [rating, setRating] = useState(0);
  const [feedbackText, setFeedbackText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating < 1 || rating > 5) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/sessions/${sessionId}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, feedbackText: feedbackText || null }),
      });
      if (res.ok) setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-background p-4 flex items-center justify-center">
        <Card className="w-full max-w-[375px]">
          <CardHeader>
            <CardTitle>Thank you</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Your feedback helps us improve. We hope the session was helpful.
            </p>
            <Button
              className="mt-4 min-h-[48px] w-full"
              variant="outline"
              onClick={() => router.push("/")}
            >
              Back to home
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-[375px]">
        <h1 className="text-xl font-semibold mb-4">Session feedback</h1>
        <form onSubmit={handleSubmit} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">How was your session?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2 justify-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    className="min-w-[48px] min-h-[48px] rounded-full border-2 text-xl focus:outline-none focus:ring-2 focus:ring-primary"
                    style={{
                      borderColor: rating >= star ? "#1A7A4A" : "var(--border)",
                      backgroundColor: rating >= star ? "#1A7A4A" : "transparent",
                      color: rating >= star ? "white" : "inherit",
                    }}
                    onClick={() => setRating(star)}
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <Label htmlFor="feedback-text">Additional feedback (optional)</Label>
                <textarea
                  id="feedback-text"
                  className="flex min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[48px]"
                  placeholder="Anything you'd like to share..."
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  aria-label="Optional feedback"
                />
              </div>
            </CardContent>
          </Card>
          <Button
            type="submit"
            className="w-full min-h-[48px]"
            style={{ backgroundColor: "#1A7A4A" }}
            disabled={rating < 1 || rating > 5 || submitting}
          >
            {submitting ? "Submitting…" : "Submit feedback"}
          </Button>
        </form>
      </div>
    </div>
  );
}
