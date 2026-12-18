"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isActivePath, NAV_ITEMS } from "@/components/nav-items";

/** Menu atas untuk layar lebar. Di HP menu pindah ke bawah (MobileNav). */
export function SiteNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Navigasi utama" className="hidden md:block">
      <ul className="-mr-3 flex gap-1">
        {NAV_ITEMS.map(({ href, label }) => {
          const isActive = isActivePath(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={
                  pathname === href ? "page" : isActive ? "true" : undefined
                }
                className={`flex min-h-16 items-center border-b-4 px-3 pt-1 font-display text-lg uppercase italic active:bg-tint ${
                  isActive
                    ? "border-accent font-bold"
                    : "border-transparent font-semibold hover:border-line"
                }`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
