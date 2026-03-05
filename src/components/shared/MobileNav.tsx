"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const BRAND_GREEN = "#1A7A4A";

const navItems = [
  { href: "/dashboard", label: "Home", icon: "🏠" },
  { href: "/sessions", label: "Sessions", icon: "📅" },
  { href: "/profile", label: "Profile", icon: "👤" },
  { href: "/credits", label: "Credits", icon: "⭐" },
] as const;

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t bg-background pb-[env(safe-area-inset-bottom)] pt-2 md:hidden"
      style={{ minHeight: "56px" }}
    >
      {navItems.map(({ href, label, icon }) => {
        const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className="flex min-w-[48px] min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-md px-2 text-xs transition-colors"
            style={{ color: isActive ? BRAND_GREEN : "var(--muted-foreground)" }}
            aria-current={isActive ? "page" : undefined}
          >
            <span className="text-lg" aria-hidden>{icon}</span>
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
