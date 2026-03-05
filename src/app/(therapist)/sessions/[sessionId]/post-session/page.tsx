"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SoapNoteDisplay } from "@/components/notes/SoapNoteDisplay";
import { SoapNoteEditor } from "@/components/notes/SoapNoteEditor";

const POLL_INTERVAL_MS = 5000;
const NOTES_TIMEOUT_MS = 3 * 60 * 1000;

type NoteData = {
  id: string;
  noteType: string;
  content: Record<string, unknown>;
  isEdited: boolean;
  editedAt: string | null;
};

export default function TherapistPostSessionPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;
  const [token, setToken] = useState<string | null>(null);
  const [notesStatus, setNotesStatus] = useState<"loading" | "ready" | "timeout" | "error">("loading");
  const [note, setNote] = useState<NoteData | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pdfTaskId, setPdfTaskId] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const pollStartRef = useState(() => Date.now())[0];

  const fetchNotes = useCallback(async (t: string) => {
    const res = await apiFetch(`/api/sessions/${sessionId}/notes`, { token: t });
    const json = await res.json();
    const data = json.data ?? json;
    if (data.ready && data.note) {
      setNote({
        id: data.note.id,
        noteType: data.note.noteType ?? "soap",
        content: data.note.content ?? {},
        isEdited: data.note.isEdited ?? false,
        editedAt: data.note.editedAt ?? null,
      });
      setNotesStatus("ready");
      return true;
    }
    return false;
  }, [sessionId]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      const t = session?.access_token ?? null;
      setToken(t);
      if (!t) {
        setNotesStatus("error");
        return;
      }
      fetchNotes(t).then((ready) => {
        if (ready) return;
        interval = setInterval(async () => {
          if (Date.now() - pollStartRef > NOTES_TIMEOUT_MS) {
            if (interval) clearInterval(interval);
            setNotesStatus("timeout");
            return;
          }
          const done = await fetchNotes(t);
          if (done && interval) clearInterval(interval);
        }, POLL_INTERVAL_MS);
      });
    });
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [sessionId, fetchNotes, pollStartRef]);

  const handleSave = useCallback(
    async (content: Record<string, unknown>) => {
      if (!token) return;
      setSaving(true);
      try {
        const res = await apiFetch(`/api/sessions/${sessionId}/notes`, {
          token,
          method: "PUT",
          body: JSON.stringify({ content }),
        });
        if (res.ok) {
          setNote((prev) => (prev ? { ...prev, content } : null));
          setEditing(false);
        }
      } finally {
        setSaving(false);
      }
    },
    [sessionId, token]
  );

  const handleExportPdf = useCallback(async () => {
    if (!token) return;
    setPdfLoading(true);
    try {
      const res = await apiFetch(`/api/sessions/${sessionId}/notes/pdf`, {
        token,
        method: "POST",
      });
      const json = await res.json();
      const data = json.data ?? json;
      const taskId = data.taskId;
      if (taskId) {
        setPdfTaskId(taskId);
        const poll = setInterval(async () => {
          const statusRes = await apiFetch(`/api/tasks/${taskId}/status`, { token });
          const statusJson = await statusRes.json();
          const statusData = statusJson.data ?? statusJson;
          if (statusData.status === "SUCCESS" && statusData.result?.url) {
            clearInterval(poll);
            setPdfLoading(false);
            setPdfTaskId(null);
            window.open(statusData.result.url, "_blank");
          } else if (statusData.status === "FAILURE") {
            clearInterval(poll);
            setPdfLoading(false);
            setPdfTaskId(null);
          }
        }, 2000);
      }
    } catch {
      setPdfLoading(false);
    }
  }, [sessionId, token]);

  if (notesStatus === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <p className="font-medium">Generating your notes…</p>
          <p className="text-sm text-muted-foreground mt-1">
            This takes about 30 seconds.
          </p>
        </div>
      </div>
    );
  }

  if (notesStatus === "timeout") {
    return (
      <div className="min-h-screen p-4">
        <Card className="max-w-[375px] mx-auto">
          <CardHeader>
            <CardTitle>Notes not ready yet</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-sm">
              Note generation is taking longer than usual. You can try again later or enter notes manually.
            </p>
            <Button
              className="mt-4 min-h-[48px] w-full"
              variant="outline"
              onClick={() => router.push("/therapist/sessions")}
            >
              Back to sessions
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (notesStatus === "error" || !note) {
    return (
      <div className="min-h-screen p-4">
        <Card className="max-w-[375px] mx-auto">
          <CardHeader>
            <CardTitle>Unable to load notes</CardTitle>
          </CardHeader>
          <CardContent>
            <Button
              className="min-h-[48px] w-full"
              variant="outline"
              onClick={() => router.push("/therapist/sessions")}
            >
              Back to sessions
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 max-w-[800px] mx-auto">
      <h1 className="text-xl font-semibold mb-4">Session notes</h1>
      {editing ? (
        <SoapNoteEditor
          note={{ noteType: note.noteType, content: note.content }}
          onSave={handleSave}
          onCancel={() => setEditing(false)}
          autosaveIntervalMs={30_000}
        />
      ) : (
        <>
          <SoapNoteDisplay
            note={{ noteType: note.noteType, content: note.content }}
            onEdit={() => setEditing(true)}
          />
          <div className="flex flex-wrap gap-2 mt-6">
            <Button
              className="min-h-[48px]"
              variant="outline"
              disabled={pdfLoading}
              onClick={handleExportPdf}
            >
              {pdfLoading ? "Generating PDF…" : "Export PDF"}
            </Button>
            <Button
              className="min-h-[48px]"
              variant="default"
              onClick={() => router.push("/therapist/sessions")}
            >
              Next session
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
