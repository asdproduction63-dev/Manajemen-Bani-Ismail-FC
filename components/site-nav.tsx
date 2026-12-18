"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/klasemen", label: "Klasemen" },
  { href: "/jadwal", label: "Jadwal" },
  { href: "/hasil", label: "Hasil" },
  { href: "/patungan", label: "Patungan" },
  { href: "/agenda", label: "Agenda" },
];

export function SiteNav() {
  const pathname = usePathname();

  return (
    // Di panel admin, ponsel cukup memakai menu admin; nama situs tetap
    // membawa kembali ke beranda.
    <nav
      aria-label="Navigasi utama"
      className={pathname.startsWith("/admin") ? "hidden md:block" : undefined}
    >
      <ul className="-mx-3 flex justify-between text-sm min-[360px]:text-[0.9375rem] min-[400px]:text-base md:mx-0 md:-mr-3 md:justify-start md:gap-1 md:text-base">
        {NAV_ITEMS.map(({ href, label }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={
                  pathname === href ? "page" : isActive ? "true" : undefined
                }
                className={`flex min-h-11 min-w-11 items-center justify-center border-b-4 px-1 pt-1 min-[400px]:px-2 md:px-3 active:bg-tint md:min-h-16 ${
                  isActive
                    ? "border-accent font-semibold"
                    : "border-transparent font-medium hover:border-line"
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
