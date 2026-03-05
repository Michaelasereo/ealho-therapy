/**
 * Availability slot logic. All times in WAT (UTC+1).
 * Slot formula: start + (duration + buffer) * n until end.
 * Never use Google Calendar or Cal.com.
 */

import { Redis } from "@upstash/redis";
import { prisma } from "@/lib/prisma/client";

const SLOT_LOCK_TTL_SECONDS = 600; // 10 minutes

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Generate time slots between startTime and endTime.
 * Each slot is startTime + (durationMinutes + bufferMinutes) * n.
 * Never includes a slot that would end after endTime.
 */
export function generateSlots(
  startTime: string,
  endTime: string,
  durationMinutes: number,
  bufferMinutes: number
): string[] {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  const step = durationMinutes + bufferMinutes;
  const slots: string[] = [];
  let slotStart = start;
  while (slotStart + durationMinutes <= end) {
    slots.push(minutesToTime(slotStart));
    slotStart += step;
  }
  return slots;
}

function getRedis(): Redis | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return new Redis({ url, token });
}

function slotKey(therapistId: string, date: string, startTime: string): string {
  return `slot:${therapistId}:${date}:${startTime}`;
}

export async function lockSlot(
  therapistId: string,
  date: string,
  startTime: string,
  bookingId: string
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  const key = slotKey(therapistId, date, startTime);
  await redis.set(key, bookingId, { ex: SLOT_LOCK_TTL_SECONDS });
}

export async function unlockSlot(
  therapistId: string,
  date: string,
  startTime: string
): Promise<void> {
  const redis = getRedis();
  if (!redis) return;
  await redis.del(slotKey(therapistId, date, startTime));
}

export async function isSlotLocked(
  therapistId: string,
  date: string,
  startTime: string
): Promise<boolean> {
  const redis = getRedis();
  if (!redis) return false;
  const key = slotKey(therapistId, date, startTime);
  const val = await redis.get(key);
  return val != null;
}

/**
 * Get available slots for a therapist on a date (WAT).
 * Checks weekly schedule, overrides (block or extra), confirmed bookings, and Redis locks.
 */
export async function getAvailableSlots(
  therapistId: string,
  date: string
): Promise<string[]> {
  const d = new Date(date + "T12:00:00.000Z");
  const dayOfWeek = d.getUTCDay() === 0 ? 6 : d.getUTCDay() - 1; // 0 Mon .. 6 Sun

  const override = await prisma.therapyAvailabilityOverride.findFirst({
    where: {
      therapistId,
      date: new Date(date),
    },
  });

  if (override?.isBlocked) return [];

  const schedule = await prisma.therapyAvailabilitySchedule.findFirst({
    where: {
      therapistId,
      dayOfWeek,
      isActive: true,
    },
  });

  let startTime: string;
  let endTime: string;
  let durationMinutes: number;
  let bufferMinutes: number;

  if (override && !override.isBlocked && override.startTime != null && override.endTime != null) {
    startTime = override.startTime;
    endTime = override.endTime;
    durationMinutes = schedule?.sessionDurationMinutes ?? 60;
    bufferMinutes = schedule?.bufferMinutes ?? 0;
  } else if (schedule) {
    startTime = schedule.startTime;
    endTime = schedule.endTime;
    durationMinutes = schedule.sessionDurationMinutes;
    bufferMinutes = schedule.bufferMinutes;
  } else {
    return [];
  }

  const allSlots = generateSlots(startTime, endTime, durationMinutes, bufferMinutes);

  const booked = await prisma.therapyBooking.findMany({
    where: {
      therapistId,
      date: new Date(date),
      status: { in: ["pending", "confirmed"] },
    },
    select: { startTime: true },
  });
  const bookedSet = new Set(booked.map((b) => b.startTime));

  const locked: string[] = [];
  for (const slot of allSlots) {
    const locked_ = await isSlotLocked(therapistId, date, slot);
    if (locked_) locked.push(slot);
  }
  const lockedSet = new Set(locked);

  return allSlots.filter((s) => !bookedSet.has(s) && !lockedSet.has(s));
}
