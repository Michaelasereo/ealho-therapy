"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function PatientChangePasswordPage() {
  return (
    <div className="min-h-screen bg-background p-4 pb-24 max-w-[375px] mx-auto md:max-w-none">
      <h1 className="text-xl font-semibold mb-4">Change password</h1>
      <p className="text-sm text-muted-foreground mb-4">Password change — use Supabase auth reset flow.</p>
      <Button asChild variant="outline" className="min-h-[48px]">
        <Link href="/profile">Back to profile</Link>
      </Button>
    </div>
  );
}
