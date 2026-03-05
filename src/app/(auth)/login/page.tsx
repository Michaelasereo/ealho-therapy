"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore } from "@/stores/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";

const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const { setUser, setRole, setStatus, setIsLoading } = useAuthStore();
  const supabase = createClient();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (data: LoginForm) => {
    setError(null);
    setIsLoading(true);
    try {
      const { data: authData, error: signInError } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });
      if (signInError) {
        setError(signInError.message);
        return;
      }
      const user = authData.user;
      const meta = (user?.app_metadata ?? {}) as { role?: string; status?: string };
      const role = meta.role;
      const status = meta.status;

      setUser(user);
      setRole(role as "patient" | "therapist" | "admin" | null);
      setStatus(status ?? null);

      if (role === "therapist" && status === "rejected") {
        setError("Application not approved.");
        await supabase.auth.signOut();
        return;
      }
      if (role === "patient") {
        router.push("/dashboard");
        router.refresh();
        return;
      }
      if (role === "therapist" && status === "approved") {
        router.push("/therapist/dashboard");
        router.refresh();
        return;
      }
      if (role === "therapist" && status === "pending") {
        router.push("/therapist/pending");
        router.refresh();
        return;
      }
      if (role === "admin") {
        router.push("/admin/dashboard");
        router.refresh();
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <Card className="w-full max-w-[375px]">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
          <CardDescription>One login for patients, therapists, and admins.</CardDescription>
        </CardHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...register("email")}
                aria-invalid={!!errors.email}
              />
              {errors.email && (
                <p className="text-sm text-destructive">{errors.email.message}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register("password")}
                aria-invalid={!!errors.password}
              />
              {errors.password && (
                <p className="text-sm text-destructive">{errors.password.message}</p>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full min-h-[48px]" disabled={isSubmitting}>
              {isSubmitting ? "Signing in…" : "Sign in"}
            </Button>
            <div className="text-center text-sm text-muted-foreground space-y-1">
              <p>
                <Link href="/signup" className="text-primary underline underline-offset-2">
                  New patient? Sign up
                </Link>
              </p>
              <p>
                <Link href="/therapist/enroll" className="text-primary underline underline-offset-2">
                  Therapist? Apply to join
                </Link>
              </p>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
