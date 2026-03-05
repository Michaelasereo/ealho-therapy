"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const BRAND_GREEN = "#1A7A4A";

function useAdminDashboard() {
  return useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const res = await apiFetch("/api/admin/dashboard", { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
  });
}

export default function AdminDashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-applications"],
    queryFn: async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error("Unauthorized");
      const res = await apiFetch("/api/admin/therapist-applications", { token: session.access_token });
      if (!res.ok) throw new Error("Failed to load");
      const json = await res.json();
      return json.data ?? json;
    },
  });
  const { data: stats, isLoading: statsLoading, error: statsError } = useAdminDashboard();

  if (statsLoading && !stats) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }
  if (statsError) {
    return (
      <div className="flex min-h-screen items-center justify-center p-4">
        <p className="text-destructive">Failed to load dashboard.</p>
      </div>
    );
  }

  const applications = (data?.applications ?? []) as Array<Record<string, unknown>>;
  const pendingCount = stats?.pendingApplications ?? 0;

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-4xl space-y-6">
        <h1 className="text-xl font-semibold">Admin dashboard</h1>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">{stats?.totalPatients ?? 0}</p>
              <p className="text-xs text-muted-foreground">Registered patients</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">{stats?.totalTherapists ?? 0}</p>
              <p className="text-xs text-muted-foreground">Approved therapists</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">{stats?.sessionsThisMonth ?? 0}</p>
              <p className="text-xs text-muted-foreground">Sessions this month</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-2xl font-semibold">₦{(stats?.revenueThisMonth ?? 0).toLocaleString("en-NG")}</p>
              <p className="text-xs text-muted-foreground">Revenue this month</p>
            </CardContent>
          </Card>
        </div>

        {pendingCount > 0 && (
          <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20">
            <CardHeader>
              <CardTitle className="text-base">Pending therapist applications ({pendingCount})</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">Review and approve or reject applications.</p>
              <Button asChild style={{ backgroundColor: BRAND_GREEN }} className="min-h-[48px]">
                <Link href="/admin/therapists?filter=pending">Review applications</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending applications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {applications.length === 0 ? (
              <p className="text-sm text-muted-foreground">No pending applications.</p>
            ) : (
              applications.map((app: Record<string, unknown>) => (
                <AdminReviewRow key={String(app.therapistId)} application={app} />
              ))
            )}
          </CardContent>
        </Card>

        <div className="flex gap-2">
          <Button asChild variant="outline" className="min-h-[48px]">
            <Link href="/admin/therapists">Therapist management</Link>
          </Button>
          <Button asChild variant="outline" className="min-h-[48px]">
            <Link href="/admin/users">User management</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function AdminReviewRow({ application }: { application: Record<string, unknown> }) {
  const [showModal, setShowModal] = useState(false);
  return (
    <>
      <div className="flex items-center justify-between rounded-lg border p-3">
        <div>
          <p className="font-medium">{application.fullName}</p>
          <p className="text-sm text-muted-foreground">
            {(application.specializations as string[])?.join(", ") ?? "—"}
          </p>
          <p className="text-xs text-muted-foreground">
            Applied: {application.applicationDate ? String(application.applicationDate).slice(0, 10) : "—"}
          </p>
        </div>
        <Button size="sm" className="min-h-[48px]" style={{ backgroundColor: BRAND_GREEN }} onClick={() => setShowModal(true)}>
          Review
        </Button>
      </div>
      {showModal && (
        <AdminReviewModal
          application={application}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
}

function AdminReviewModal({ application, onClose }: { application: Record<string, unknown>; onClose: () => void }) {
  const [rejectReason, setRejectReason] = useState("");
  const [showReject, setShowReject] = useState(false);
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();
  const handleApprove = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await apiFetch(`/api/admin/therapists/${application.therapistId}/approve`, {
        token: session.access_token,
        method: "PUT",
      });
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
        queryClient.invalidateQueries({ queryKey: ["admin-applications"] });
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };
  const handleReject = async () => {
    if (!rejectReason.trim()) return;
    setLoading(true);
    try {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) return;
      const res = await apiFetch(`/api/admin/therapists/${application.therapistId}/reject`, {
        token: session.access_token,
        method: "PUT",
        body: JSON.stringify({ reason: rejectReason }),
      });
      if (res.ok) {
        queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
        queryClient.invalidateQueries({ queryKey: ["admin-applications"] });
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <Card className="max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Review application</CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <p><strong>Name:</strong> {String(application.fullName)}</p>
          <p><strong>Bio:</strong> {String(application.bio ?? "—")}</p>
          <p><strong>Specializations:</strong> {(application.specializations as string[])?.join(", ") ?? "—"}</p>
          <p><strong>Qualifications:</strong> {(application.qualifications as string[])?.join(", ") ?? "—"}</p>
          {!showReject ? (
            <div className="flex gap-2">
              <Button className="min-h-[48px] flex-1" style={{ backgroundColor: BRAND_GREEN }} onClick={handleApprove} disabled={loading}>
                Approve
              </Button>
              <Button variant="destructive" className="min-h-[48px] flex-1" onClick={() => setShowReject(true)} disabled={loading}>
                Reject
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <label className="text-sm font-medium">Rejection reason (required)</label>
              <textarea
                className="w-full min-h-[80px] rounded-md border px-3 py-2 text-sm"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Provide a reason for the applicant."
              />
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setShowReject(false)}>Back</Button>
                <Button variant="destructive" onClick={handleReject} disabled={!rejectReason.trim() || loading}>
                  Submit rejection
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
