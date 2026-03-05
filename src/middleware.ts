import { createServerClient } from "@supabase/auth-helpers-nextjs";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED_PREFIXES = ["/dashboard", "/sessions", "/history", "/profile", "/therapist", "/admin"] as const;
const PUBLIC_PATHS = [
  "/",
  "/login",
  "/signup",
  "/verify",
  "/therapist/enroll",
  "/admin/login",
];

function isPublicPath(path: string): boolean {
  if (path === "/admin/login") return true;
  if (PUBLIC_PATHS.some((p) => path === p || path.startsWith(p + "/"))) return true;
  if (path.startsWith("/book")) return true;
  if (path.startsWith("/session/join")) return true;
  if (/^\/sessions\/[^/]+\/feedback$/.test(path)) return true;
  return false;
}

function isProtectedPath(path: string): boolean {
  if (isPublicPath(path)) return false;
  if (path === "/admin/login") return false;
  return PROTECTED_PREFIXES.some((prefix) => path.startsWith(prefix));
}

export async function middleware(req: NextRequest) {
  const res = NextResponse.next();

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return req.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            res.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { session },
  } = await supabase.auth.getSession();
  const role = session?.user?.app_metadata?.role as string | undefined;
  const status = session?.user?.app_metadata?.status as string | undefined;
  const path = req.nextUrl.pathname;

  // Unauthenticated → protected route: redirect to login
  if (!session && isProtectedPath(path)) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Therapist with status rejected: no access to /therapist/*, redirect to login
  if (role === "therapist" && status === "rejected" && path.startsWith("/therapist")) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Therapist with status pending on dashboard → redirect to pending page
  if (
    role === "therapist" &&
    status === "pending" &&
    path.startsWith("/therapist/dashboard")
  ) {
    return NextResponse.redirect(new URL("/therapist/pending", req.url));
  }

  // Patient on /therapist/* or /admin/* → dashboard
  if (role === "patient" && (path.startsWith("/therapist") || path.startsWith("/admin"))) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Therapist on /admin/* → therapist dashboard
  if (role === "therapist" && path.startsWith("/admin")) {
    return NextResponse.redirect(new URL("/therapist/dashboard", req.url));
  }

  // Admin on /dashboard (patient dashboard) → admin dashboard
  if (role === "admin" && (path === "/dashboard" || path.startsWith("/dashboard/"))) {
    return NextResponse.redirect(new URL("/admin/dashboard", req.url));
  }

  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
