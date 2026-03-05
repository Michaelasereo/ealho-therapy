// Ealho Therapy — session types. Agora video, WAT.

export type SessionStatus = "scheduled" | "live" | "ended" | "cancelled";

export interface Session {
  id: string;
  bookingId: string;
  therapistId: string;
  patientId: string | null;
  startTime: string;
  endTime: string;
  status: SessionStatus;
}
