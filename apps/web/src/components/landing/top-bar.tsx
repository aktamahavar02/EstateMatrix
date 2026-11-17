"use client";

import { Badge } from "@niveshghar/ui/components/badge";
import { cn } from "@niveshghar/ui/lib/utils";
import {
  ArrowRightIcon,
  Building2Icon,
  GitCompareIcon,
  LogInIcon,
  MapIcon,
  MenuIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { Logo } from "@/components/logo";
import { ModeToggle } from "@/components/mode-toggle";
import { useCompareList } from "@/components/properties/compare-list";
import UserMenu from "@/components/user-menu";
import { authClient } from "@/lib/auth-client";
import { loginHref } from "@/lib/login-redirect";

const NAV_LINKS: { href: Route; label: string; icon: typeof SearchIcon }[] = [
  { href: "/search", label: "Search", icon: SearchIcon },
  { href: "/map", label: "Map", icon: MapIcon },
  { href: "/developers", label: "Developers", icon: Building2Icon },
  { href: "/compare", label: "Compare", icon: GitCompareIcon },
];

/**
 * Floating Header Navbar matching the reference image:
 * - Floating rounded card container (approx. 68px height)
 * - Solid White background with subtle border (#E8E2D8) and soft elevation
 * - Deep Forest Green (#124638) brand logo
 * - Center links: Search, Map, Developers, Compare
 * - Right: Theme toggle + Divider + Pill "Sign In" button with arrow
 */
export default function TopBar() {
  const pathname = usePathname();
  const comparing = useCompareList().length;
  const { data: session } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <div className="sticky top-0 z-40 w-full px-4 sm:px-8 pt-4 pb-2">
      <header className="mx-auto flex h-[68px] w-full max-w-7xl items-center justify-between rounded-full border border-[#E8E2D8] bg-white px-6 sm:px-8 shadow-[0_4px_24px_rgba(18,70,56,0.06)] transition-all duration-200">
        {/* Left: Brand Logo */}
        <Link
          href="/"
          className="group flex items-center gap-2 text-[#124638] transition-opacity hover:opacity-90"
          aria-label="NiveshGhar home"
        >
          <Logo className="text-xl font-bold tracking-tight text-[#124638]" />
        </Link>

        {/* Center / Navigation Links */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map(({ href, label }) => {
            const isActive = href === "/search" ? pathname.startsWith("/search") : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "relative inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "text-[#124638] font-bold"
                    : "text-[#243A32] hover:text-[#124638] hover:bg-[#F8F1E9]",
                )}
              >
                <span>{label}</span>
                {href === "/compare" && comparing > 0 && (
                  <Badge className="h-5 min-w-5 rounded-full bg-[#C99532] px-1.5 text-[11px] font-bold text-white border-none">
                    {comparing}
                  </Badge>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Actions: Theme Toggle + Divider + Pill "Sign In" Button */}
        <div className="hidden items-center gap-3 md:flex">
          <ModeToggle collapsed />

          <span className="h-5 w-px bg-[#E8E2D8]" aria-hidden="true" />

          {session ? (
            <UserMenu collapsed />
          ) : (
            <Link
              href={pathname.startsWith("/login") ? "/login" : loginHref(pathname)}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#124638] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#245B4D] active:scale-95"
            >
              <ArrowRightIcon className="size-4 -scale-x-100" />
              <span>Sign In</span>
            </Link>
          )}
        </div>

        {/* Mobile Hamburger Button */}
        <div className="flex items-center gap-2 md:hidden">
          <ModeToggle collapsed />
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="inline-flex size-10 items-center justify-center rounded-full border border-[#E8E2D8] text-[#124638] hover:bg-[#F8F1E9] transition-colors"
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <XIcon className="size-5" /> : <MenuIcon className="size-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Menu Dropdown */}
      {mobileOpen && (
        <div className="mx-auto mt-2 w-full max-w-7xl rounded-2xl border border-[#E8E2D8] bg-white p-6 shadow-xl md:hidden animate-in fade-in slide-in-from-top-2 duration-150">
          <nav className="flex flex-col gap-2">
            {NAV_LINKS.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl px-4 py-3 text-base font-medium text-[#243A32] hover:bg-[#F8F1E9]"
              >
                <span className="flex items-center gap-3">
                  <Icon className="size-5 text-[#124638]" />
                  {label}
                </span>
                {href === "/compare" && comparing > 0 && (
                  <Badge className="bg-[#C99532] text-white border-none">{comparing}</Badge>
                )}
              </Link>
            ))}
            <div className="mt-3 pt-4 border-t border-[#E8E2D8]">
              {session ? (
                <div className="flex justify-between items-center py-2 px-1">
                  <span className="text-sm text-[#68736D]">Signed in</span>
                  <UserMenu collapsed={false} />
                </div>
              ) : (
                <Link
                  href={pathname.startsWith("/login") ? "/login" : loginHref(pathname)}
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#124638] py-3 text-base font-semibold text-white shadow-sm hover:bg-[#245B4D]"
                >
                  <LogInIcon className="size-5" />
                  Sign In to NiveshGhar
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </div>
  );
}
