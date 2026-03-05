// Ealho Therapy — SOAP and intake note types. Therapist-only. No full patient name in content.

export interface SoapNoteSection {
  subjective?: string;
  objective?: string;
  assessment?: string;
  plan?: string;
  riskAssessment?: string;
}

export interface IntakeAssessment {
  presentingConcern?: string;
  history?: string;
  riskAssessment?: string;
  [key: string]: unknown;
}
