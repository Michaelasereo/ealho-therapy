"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { useBookingStore } from "@/stores/bookingStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

const SPECIALIZATIONS = [
  "Anxiety",
  "Depression",
  "PTSD",
  "Relationship issues",
  "Grief",
  "Stress",
  "Trauma",
  "Other",
];

const step1Schema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().min(1, "Phone is required"),
});
const step2Schema = z.object({
  specializations: z.string().min(1, "Select at least one"), // comma-separated for form
  qualifications: z.string().min(1, "Qualifications required"),
  bio: z.string().min(50, "Bio must be at least 50 characters"),
});
const step3Schema = z.object({
  profilePhoto: z.any().optional(),
  credentials: z.any().optional(),
});

type Step1Form = z.infer<typeof step1Schema>;
type Step2Form = z.infer<typeof step2Schema>;
type Step3Form = z.infer<typeof step3Schema>;

export default function TherapistEnrollPage() {
  const router = useRouter();
  const { enrollStep, setEnrollStep, enrollFormData, setEnrollFormData, reset } = useBookingStore();
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const supabase = createClient();

  const step1Form = useForm<Step1Form>({
    resolver: zodResolver(step1Schema),
    defaultValues: {
      fullName: (enrollFormData.fullName as string) ?? "",
      email: (enrollFormData.email as string) ?? "",
      password: "",
      phone: (enrollFormData.phone as string) ?? "",
    },
  });
  const step2Form = useForm<Step2Form>({
    resolver: zodResolver(step2Schema),
    defaultValues: {
      specializations: Array.isArray(enrollFormData.specializations)
        ? (enrollFormData.specializations as string[]).join(",")
        : (enrollFormData.specializations as string) ?? "",
      qualifications: (enrollFormData.qualifications as string) ?? "",
      bio: (enrollFormData.bio as string) ?? "",
    },
  });
  const step3Form = useForm<Step3Form>({
    resolver: zodResolver(step3Schema),
    defaultValues: {},
  });

  const onStep1 = step1Form.handleSubmit((data) => {
    setEnrollFormData({ ...enrollFormData, ...data });
    setEnrollStep(2);
  });
  const onStep2 = step2Form.handleSubmit((data) => {
    const specializations = data.specializations ? data.specializations.split(",").map((s) => s.trim()).filter(Boolean) : [];
    setEnrollFormData({ ...enrollFormData, ...data, specializations });
    setEnrollStep(3);
  });
  const onStep3 = step3Form.handleSubmit((data) => {
    setEnrollFormData({ ...enrollFormData, profilePhoto: data.profilePhoto, credentials: data.credentials });
    setEnrollStep(4);
  });

  const onSubmit = async () => {
    setError(null);
    const data = enrollFormData as Step1Form & Step2Form & { phone?: string; specializations?: string[] };
    const specializations = Array.isArray(data.specializations) ? data.specializations : [];
    try {
      const { error: signUpError } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          data: {
            role: "therapist",
            full_name: data.fullName,
            phone: data.phone ?? "",
            specializations,
            qualifications: data.qualifications,
            bio: data.bio,
          },
        },
      });
      if (signUpError) {
        setError(signUpError.message);
        return;
      }
      setSubmitted(true);
      reset();
    } catch {
      setError("Something went wrong. Please try again.");
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-background">
        <Card className="w-full max-w-[375px]">
          <CardHeader>
            <CardTitle>Application submitted</CardTitle>
            <CardDescription>
              We will review your application and get back to you within 48 hours.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              You can sign in at{" "}
              <Link href="/login" className="text-primary underline underline-offset-2">
                /login
              </Link>{" "}
              once your account is approved.
            </p>
          </CardContent>
          <CardFooter>
            <Button asChild className="w-full min-h-[48px]">
              <Link href="/login">Back to sign in</Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-[375px]">
        <CardHeader>
          <CardTitle>Therapist application — Step {enrollStep} of 4</CardTitle>
          <CardDescription>
            {enrollStep === 1 && "Personal details"}
            {enrollStep === 2 && "Professional details"}
            {enrollStep === 3 && "Documents"}
            {enrollStep === 4 && "Review and submit"}
          </CardDescription>
        </CardHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (enrollStep === 1) onStep1();
            else if (enrollStep === 2) onStep2();
            else if (enrollStep === 3) onStep3();
            else onSubmit();
          }}
        >
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {enrollStep === 1 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input
                    id="fullName"
                    {...step1Form.register("fullName")}
                    aria-invalid={!!step1Form.formState.errors.fullName}
                  />
                  {step1Form.formState.errors.fullName && (
                    <p className="text-sm text-destructive">{step1Form.formState.errors.fullName.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    {...step1Form.register("email")}
                    aria-invalid={!!step1Form.formState.errors.email}
                  />
                  {step1Form.formState.errors.email && (
                    <p className="text-sm text-destructive">{step1Form.formState.errors.email.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    {...step1Form.register("password")}
                    aria-invalid={!!step1Form.formState.errors.password}
                  />
                  {step1Form.formState.errors.password && (
                    <p className="text-sm text-destructive">{step1Form.formState.errors.password.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    {...step1Form.register("phone")}
                    aria-invalid={!!step1Form.formState.errors.phone}
                  />
                  {step1Form.formState.errors.phone && (
                    <p className="text-sm text-destructive">{step1Form.formState.errors.phone.message}</p>
                  )}
                </div>
              </>
            )}

            {enrollStep === 2 && (
              <>
                <div className="space-y-2">
                  <Label>Specializations (select at least one)</Label>
                  <div className="grid grid-cols-1 gap-2">
                    {SPECIALIZATIONS.map((s) => (
                      <label key={s} className="flex items-center gap-2 text-sm min-h-[48px]">
                        <input
                          type="checkbox"
                          value={s}
                          className="h-4 w-4 rounded border-input"
                          checked={step2Form.watch("specializations")?.includes(s) ?? false}
                          onChange={(e) => {
                            const current = step2Form.getValues("specializations")?.split(",").filter(Boolean) ?? [];
                            const next = e.target.checked
                              ? [...current, s]
                              : current.filter((x) => x !== s);
                            step2Form.setValue("specializations", next.join(","), { shouldValidate: true });
                          }}
                        />
                        {s}
                      </label>
                    ))}
                  </div>
                  {step2Form.formState.errors.specializations && (
                    <p className="text-sm text-destructive">{step2Form.formState.errors.specializations.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="qualifications">Qualifications</Label>
                  <Input
                    id="qualifications"
                    {...step2Form.register("qualifications")}
                    placeholder="e.g. MSc Clinical Psychology"
                    aria-invalid={!!step2Form.formState.errors.qualifications}
                  />
                  {step2Form.formState.errors.qualifications && (
                    <p className="text-sm text-destructive">{step2Form.formState.errors.qualifications.message}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bio">Bio (min 50 characters)</Label>
                  <textarea
                    id="bio"
                    className="flex min-h-[100px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
                    {...step2Form.register("bio")}
                    aria-invalid={!!step2Form.formState.errors.bio}
                  />
                  {step2Form.formState.errors.bio && (
                    <p className="text-sm text-destructive">{step2Form.formState.errors.bio.message}</p>
                  )}
                </div>
              </>
            )}

            {enrollStep === 3 && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="profilePhoto">Profile photo (optional)</Label>
                  <Input
                    id="profilePhoto"
                    type="file"
                    accept="image/*"
                    {...step3Form.register("profilePhoto")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="credentials">Credentials document (optional)</Label>
                  <Input
                    id="credentials"
                    type="file"
                    accept=".pdf,image/*"
                    {...step3Form.register("credentials")}
                  />
                </div>
              </>
            )}

            {enrollStep === 4 && (
              <div className="text-sm space-y-2">
                <p><strong>Name:</strong> {String(enrollFormData.fullName)}</p>
                <p><strong>Email:</strong> {String(enrollFormData.email)}</p>
                <p><strong>Phone:</strong> {String(enrollFormData.phone)}</p>
                <p><strong>Specializations:</strong> {(enrollFormData.specializations as string[])?.join(", ")}</p>
                <p><strong>Qualifications:</strong> {String(enrollFormData.qualifications)}</p>
                <p><strong>Bio:</strong> {String(enrollFormData.bio).slice(0, 100)}…</p>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex gap-2">
            {enrollStep > 1 && (
              <Button
                type="button"
                variant="outline"
                className="min-h-[48px]"
                onClick={() => setEnrollStep(enrollStep - 1)}
              >
                Back
              </Button>
            )}
            <Button type="submit" className="flex-1 min-h-[48px]">
              {enrollStep < 4 ? "Next" : "Submit application"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
