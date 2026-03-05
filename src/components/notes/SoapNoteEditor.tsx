"use client";

import { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export interface SoapNoteEditorProps {
  note: { noteType: string; content: Record<string, unknown> };
  onSave: (content: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
  autosaveIntervalMs?: number;
}

export function SoapNoteEditor({
  note,
  onSave,
  onCancel,
  autosaveIntervalMs = 30_000,
}: SoapNoteEditorProps) {
  const form = useForm<{ contentJson: string }>({
    defaultValues: {
      contentJson: JSON.stringify(note.content, null, 2),
    },
  });
  const lastSavedRef = useRef<string>(form.getValues("contentJson"));
  const savingRef = useRef(false);

  useEffect(() => {
    form.reset({ contentJson: JSON.stringify(note.content, null, 2) });
    lastSavedRef.current = JSON.stringify(note.content);
  }, [note.content, form]);

  useEffect(() => {
    if (autosaveIntervalMs <= 0) return;
    const id = setInterval(async () => {
      const raw = form.getValues("contentJson");
      if (raw === lastSavedRef.current || savingRef.current) return;
      try {
        const parsed = JSON.parse(raw) as Record<string, unknown>;
        savingRef.current = true;
        await onSave(parsed);
        lastSavedRef.current = raw;
      } catch {
        // invalid JSON, skip autosave
      } finally {
        savingRef.current = false;
      }
    }, autosaveIntervalMs);
    return () => clearInterval(id);
  }, [form, onSave, autosaveIntervalMs]);

  const handleSubmit = form.handleSubmit(async (data) => {
    try {
      const parsed = JSON.parse(data.contentJson) as Record<string, unknown>;
      await onSave(parsed);
      lastSavedRef.current = data.contentJson;
    } catch (e) {
      form.setError("contentJson", {
        type: "manual",
        message: e instanceof Error ? e.message : "Invalid JSON",
      });
    }
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Edit note</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <textarea
            {...form.register("contentJson")}
            className="min-h-[400px] w-full rounded-md border border-input bg-background px-3 py-2 font-mono text-sm"
            spellCheck={false}
          />
          {form.formState.errors.contentJson && (
            <p className="text-sm text-destructive">
              {form.formState.errors.contentJson.message}
            </p>
          )}
        </CardContent>
      </Card>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="min-h-[48px]" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" className="min-h-[48px]">
          Save
        </Button>
      </div>
    </form>
  );
}
