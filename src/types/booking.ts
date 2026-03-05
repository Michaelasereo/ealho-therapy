// Ealho Therapy — booking types. Guest and registered patients.

export type BookingStatus =
  | "pending_payment"
  | "confirmed"
  | "cancelled"
  | "completed"
  | "no_show";

export interface BookingSlot {
  start: string; // ISO datetime, WAT
  end: string;
}

export interface GuestBookingDetails {
  fullName: string;
  email: string;
  phone: string;
  consent: boolean;
}
