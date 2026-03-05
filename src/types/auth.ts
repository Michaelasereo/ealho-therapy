// Ealho Therapy — auth types. Role in JWT app_metadata only.

export type Role = "patient" | "therapist" | "admin";

export type TherapistStatus = "pending" | "approved" | "rejected" | "suspended";

export interface AuthUserMetadata {
  role: Role;
  status?: TherapistStatus; // therapist only
}
