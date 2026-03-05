"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export interface SoapNoteDisplayProps {
  note: {
    noteType: string;
    content: Record<string, unknown>;
  };
  onEdit?: () => void;
  printClassName?: string;
}

function Section({
  title,
  children,
  defaultOpen = true,
  alwaysOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  alwaysOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (alwaysOpen) {
    return (
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        </CardHeader>
        <CardContent className="text-sm">{children}</CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader
        className="py-3 cursor-pointer select-none"
        onClick={() => setOpen((o) => !o)}
      >
        <CardTitle className="text-sm font-semibold flex justify-between items-center">
          {title}
          <span className="text-muted-foreground">{open ? "▼" : "▶"}</span>
        </CardTitle>
      </CardHeader>
      {open && <CardContent className="text-sm">{children}</CardContent>}
    </Card>
  );
}

function renderValue(value: unknown): React.ReactNode {
  if (value == null) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map((v, i) => <div key={i}>{renderValue(v)}</div>);
  if (typeof value === "object") {
    return (
      <div className="pl-2 space-y-1">
        {Object.entries(value as Record<string, unknown>).map(([k, v]) => (
          <div key={k}>
            <span className="font-medium text-muted-foreground">{k}: </span>
            {renderValue(v)}
          </div>
        ))}
      </div>
    );
  }
  return String(value);
}

export function SoapNoteDisplay({ note, onEdit }: SoapNoteDisplayProps) {
  const content = note.content as Record<string, unknown>;
  const isSoap = (note.noteType || "").toLowerCase() === "soap";

  if (isSoap) {
    const subjective = content.subjective as Record<string, unknown> | undefined;
    const objective = content.objective as Record<string, unknown> | undefined;
    const assessment = content.assessment as Record<string, unknown> | undefined;
    const plan = content.plan as Record<string, unknown> | undefined;
    const riskAssessment = assessment?.risk_assessment ?? assessment?.riskAssessment;

    return (
      <div className="space-y-4 print:block">
        {onEdit && (
          <div className="flex justify-end print:hidden">
            <Button variant="outline" size="sm" className="min-h-[48px]" onClick={onEdit}>
              Edit
            </Button>
          </div>
        )}
        <Section title="Subjective" defaultOpen={true}>
          {subjective ? renderValue(subjective) : "—"}
        </Section>
        <Section title="Objective" defaultOpen={true}>
          {objective ? renderValue(objective) : "—"}
        </Section>
        <Section title="Assessment (risk assessment required)" defaultOpen={true} alwaysOpen={true}>
          {assessment ? renderValue(assessment) : "—"}
        </Section>
        <Section title="Plan" defaultOpen={true}>
          {plan ? renderValue(plan) : "—"}
        </Section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {onEdit && (
        <div className="flex justify-end print:hidden">
          <Button variant="outline" size="sm" className="min-h-[48px]" onClick={onEdit}>
            Edit
          </Button>
        </div>
      )}
      {Object.entries(content).map(([key, value]) => (
        <Section key={key} title={key.replace(/_/g, " ")} defaultOpen={key.toLowerCase().includes("risk")}>
          {renderValue(value)}
        </Section>
      ))}
    </div>
  );
}
