"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const BRAND_GREEN = "#1A7A4A";
const PACKAGES = [
  { name: "Bronze", sessions: 2, tier: "bronze" },
  { name: "Silver", sessions: 4, tier: "silver" },
  { name: "Gold", sessions: 8, tier: "gold" },
  { name: "Platinum", sessions: 12, tier: "platinum" },
];

function usePatientCredits() {
  return useQuery({
    queryKey: ["patient-credits"],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const res = await apiFetch("/api/patient/credits", { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
  });
}

export default function PatientCreditsPage() {
  const { data, isLoading, error } = usePatientCredits();

  if (isLoading && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p className="text-destructive">Failed to load credits.</p>
      </div>
    );
  }

  const balance = Number(data?.balance ?? 0);
  const tier = String(data?.tier ?? "bronze");
  const transactions = (data?.transactions ?? []) as Array<Record<string, unknown>>;

  return (
    <div className="min-h-screen bg-background p-4 pb-24 max-w-[375px] mx-auto md:max-w-none">
      <h1 className="text-xl font-semibold mb-4">Credits</h1>

      <Card className="mb-6">
        <CardContent className="pt-6">
          <p className="text-sm text-muted-foreground">Current balance</p>
          <p className="text-3xl font-bold mt-1" style={{ color: BRAND_GREEN }}>{balance} sessions</p>
          <span className="inline-block mt-2 rounded-full px-3 py-1 text-sm font-medium bg-muted capitalize">{tier}</span>
        </CardContent>
      </Card>

      <Button asChild className="w-full min-h-[48px] mb-6" style={{ backgroundColor: BRAND_GREEN }}>
        <Link href="/book">Buy credits</Link>
      </Button>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-base">Credit packages</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {PACKAGES.map((pkg) => (
            <div key={pkg.tier} className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="font-medium">{pkg.name}</p>
                <p className="text-sm text-muted-foreground">{pkg.sessions} sessions</p>
              </div>
              <Button size="sm" variant="outline" className="min-h-[48px]">Select</Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Transaction history</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No transactions yet.</p>
          ) : (
            transactions.slice(0, 20).map((t: Record<string, unknown>) => (
              <div key={String(t.id)} className="flex justify-between text-sm py-2 border-b">
                <span className="capitalize">{String(t.type)}</span>
                <span>{Number(t.amount) > 0 ? "+" : ""}{Number(t.amount)}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
