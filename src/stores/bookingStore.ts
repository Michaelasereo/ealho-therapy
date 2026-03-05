import { create } from "zustand";

export interface GuestDetails {
  fullName?: string;
  email?: string;
  phone?: string;
  reason?: string;
}

interface BookingState {
  selectedTherapistId: string | null;
  selectedTherapist: Record<string, unknown> | null;
  selectedDate: string | null;
  selectedSlot: string | null;
  guestDetails: GuestDetails | null;
  consentConfirmed: boolean;
  consentTimestamp: Date | null;
  bookingId: string | null;
  paystackReference: string | null;
  enrollStep: number;
  enrollFormData: Record<string, unknown>;
  setSelectedTherapistId: (id: string | null) => void;
  setSelectedTherapist: (t: Record<string, unknown> | null) => void;
  setSelectedDate: (date: string | null) => void;
  setSelectedSlot: (slot: string | null) => void;
  setGuestDetails: (details: GuestDetails | null) => void;
  setConsentConfirmed: (v: boolean) => void;
  setConsentTimestamp: (v: Date | null) => void;
  setBookingId: (id: string | null) => void;
  setPaystackReference: (ref: string | null) => void;
  setEnrollStep: (step: number) => void;
  setEnrollFormData: (data: Record<string, unknown>) => void;
  clearBooking: () => void;
  reset: () => void;
}

const initialState = {
  selectedTherapistId: null as string | null,
  selectedTherapist: null as Record<string, unknown> | null,
  selectedDate: null as string | null,
  selectedSlot: null as string | null,
  guestDetails: null as GuestDetails | null,
  consentConfirmed: false,
  consentTimestamp: null as Date | null,
  bookingId: null as string | null,
  paystackReference: null as string | null,
  enrollStep: 1,
  enrollFormData: {} as Record<string, unknown>,
};

export const useBookingStore = create<BookingState>((set) => ({
  ...initialState,
  setSelectedTherapistId: (selectedTherapistId) => set({ selectedTherapistId }),
  setSelectedTherapist: (selectedTherapist) => set({ selectedTherapist }),
  setSelectedDate: (selectedDate) => set({ selectedDate }),
  setSelectedSlot: (selectedSlot) => set({ selectedSlot }),
  setGuestDetails: (guestDetails) => set({ guestDetails }),
  setConsentConfirmed: (consentConfirmed) => set({ consentConfirmed }),
  setConsentTimestamp: (consentTimestamp) => set({ consentTimestamp }),
  setBookingId: (bookingId) => set({ bookingId }),
  setPaystackReference: (paystackReference) => set({ paystackReference }),
  setEnrollStep: (enrollStep) => set({ enrollStep }),
  setEnrollFormData: (enrollFormData) => set({ enrollFormData }),
  clearBooking: () =>
    set({
      selectedTherapistId: null,
      selectedTherapist: null,
      selectedDate: null,
      selectedSlot: null,
      guestDetails: null,
      consentConfirmed: false,
      consentTimestamp: null,
      bookingId: null,
      paystackReference: null,
    }),
  // reset() clears everything including enroll; clearBooking() only clears booking flow
  reset: () => set(initialState),
}));
