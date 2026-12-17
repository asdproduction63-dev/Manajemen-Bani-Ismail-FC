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
    <nav aria-label="Navigasi utama">
      <ul className="-mx-3 flex text-sm min-[360px]:text-[0.9375rem] min-[400px]:text-base md:mx-0 md:text-base md:-mr-3 md:gap-1">
        {NAV_ITEMS.map(({ href, label }) => {
          const isActive = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={
                  pathname === href ? "page" : isActive ? "true" : undefined
                }
                className={`flex min-h-11 items-center border-b-4 px-1.75 pt-1 min-[360px]:px-2 md:px-3 active:bg-tint md:min-h-16 ${
                  isActive
                    ? "border-navy font-semibold"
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
