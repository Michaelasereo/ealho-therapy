"use client";

import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";

const BRAND_GREEN = "#1A7A4A";

export interface TherapistCardProps {
  id: string;
  fullName: string;
  specializations: string[];
  sessionRate: string;
  sessionDuration: number;
  profilePhoto: string | null;
}

export function TherapistCard({
  id,
  fullName,
  specializations,
  sessionRate,
  sessionDuration,
  profilePhoto,
}: TherapistCardProps) {
  const rateNum = Number(sessionRate);
  const displayRate = isNaN(rateNum) ? sessionRate : `₦${Number(sessionRate).toLocaleString("en-NG")}`;

  return (
    <Card className="overflow-hidden">
      <CardHeader className="p-0">
        <div className="relative h-48 w-full bg-muted">
          {profilePhoto ? (
            <Image
              src={profilePhoto}
              alt={fullName}
              fill
              className="object-cover"
              sizes="375px"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground">
              No photo
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2 p-4">
        <h2 className="text-lg font-semibold">{fullName}</h2>
        {specializations.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {specializations.map((s) => (
              <span
                key={s}
                className="rounded-full bg-muted px-2 py-0.5 text-xs"
              >
                {s}
              </span>
            ))}
          </div>
        )}
        <p className="text-sm text-muted-foreground">
          {displayRate} · {sessionDuration} min session
        </p>
      </CardContent>
      <CardFooter className="p-4 pt-0">
        <Button
          asChild
          className="h-12 min-h-[48px] w-full"
          style={{ backgroundColor: BRAND_GREEN }}
        >
          <Link href={`/book/${id}`}>Book Session</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
