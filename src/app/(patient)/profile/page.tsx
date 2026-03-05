"use client";

import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PatientProfilePage() {
  const router = useRouter();
  const { data: session } = useQuery({
    queryKey: ["auth-session"],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session: s } } = await supabase.auth.getSession();
      return s;
    },
  });

  return (
    <div className="min-h-screen bg-background p-4 pb-24 max-w-[375px] mx-auto md:max-w-none">
      <h1 className="text-xl font-semibold mb-4">Profile</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Personal details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <p><strong>Name:</strong> {session?.user?.user_metadata?.full_name ?? "—"}</p>
          <p><strong>Email:</strong> {session?.user?.email ?? "—"}</p>
          <p><strong>Phone:</strong> {session?.user?.user_metadata?.phone ?? "—"}</p>
        </CardContent>
        <CardContent className="pt-0">
          <Button asChild variant="outline" className="min-h-[48px] w-full">
            <Link href="/profile/edit">Edit biodata</Link>
          </Button>
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Account</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button asChild variant="outline" className="min-h-[48px] w-full">
            <Link href="/profile/change-password">Change password</Link>
          </Button>
        </CardContent>
      </Card>

      <Button
        variant="outline"
        className="min-h-[48px] w-full text-destructive"
        onClick={async () => {
          const supabase = createClient();
          await supabase.auth.signOut();
          router.push("/login");
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
