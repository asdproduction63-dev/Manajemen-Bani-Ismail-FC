"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { isActivePath, NAV_ITEMS } from "@/components/nav-items";
// Dimuat di semua halaman supaya tawaran pasang aplikasi tidak terlewat.
import "@/lib/install-prompt";

/**
 * Menu bawah untuk HP, dalam jangkauan jempol. Penanda menu aktif berupa
 * garis miring di atas ikon, mengikuti motif tepi miring situs.
 */
export function MobileNav() {
  const pathname = usePathname();
  // Panel admin punya menu sendiri.
  if (pathname.startsWith("/admin")) return null;

  return (
    <div className="md:hidden">
      {/* Mengganti tempat yang tertutup menu, supaya isi paling bawah tetap terlihat. */}
      <div
        aria-hidden="true"
        className="h-[calc(4rem+env(safe-area-inset-bottom))] bg-navy"
      />
      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-white/15 bg-navy pb-[env(safe-area-inset-bottom)] text-ondark"
      >
        <ul className="grid h-16 grid-cols-5">
          {NAV_ITEMS.map(({ href, label, icon }) => {
            const isActive = isActivePath(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={
                    pathname === href ? "page" : isActive ? "true" : undefined
                  }
                  className={`relative flex h-full flex-col items-center justify-center gap-1 active:bg-white/10 ${
                    isActive ? "text-white" : "hover:text-white"
                  }`}
                >
                  {isActive ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 h-1 w-10 -skew-x-[20deg] bg-white"
                    />
                  ) : null}
                  {icon}
                  <span
                    className={`font-display text-[0.8125rem] leading-none uppercase italic ${
                      isActive ? "font-bold" : "font-semibold"
                    }`}
                  >
                    {label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
