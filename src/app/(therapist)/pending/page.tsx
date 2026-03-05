"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export default function TherapistPendingPage() {
  const { user, signOut } = useAuth();
  const email = user?.email ?? "";
  const meta = (user?.user_metadata ?? {}) as { full_name?: string; phone?: string; specializations?: string[]; qualifications?: string; bio?: string };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-[375px]">
        <CardHeader>
          <CardTitle>Application under review</CardTitle>
          <CardDescription>
            We will review your application and notify you within 48 hours.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            You can sign out below. Once approved, you will be able to sign in and access your dashboard.
          </p>
          <div className="text-sm space-y-1 border rounded-lg p-4 bg-muted/50">
            <p><strong>Email:</strong> {email}</p>
            {meta.full_name && <p><strong>Name:</strong> {meta.full_name}</p>}
            {meta.phone && <p><strong>Phone:</strong> {meta.phone}</p>}
            {Array.isArray(meta.specializations) && meta.specializations.length > 0 && (
              <p><strong>Specializations:</strong> {meta.specializations.join(", ")}</p>
            )}
            {meta.qualifications && <p><strong>Qualifications:</strong> {meta.qualifications}</p>}
            {meta.bio && <p><strong>Bio:</strong> {String(meta.bio).slice(0, 80)}…</p>}
          </div>
        </CardContent>
        <CardFooter>
          <Button variant="outline" className="w-full min-h-[48px]" onClick={() => signOut()}>
            Sign out
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
