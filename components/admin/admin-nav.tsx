"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { logout } from "@/app/admin/actions";
import { LogoutButton } from "@/components/admin/logout-button";

const ITEMS = [
  { href: "/admin/pertandingan", label: "Pertandingan" },
  { href: "/admin/series", label: "Series" },
  { href: "/admin/daftar-tunggu", label: "Daftar tunggu" },
  { href: "/admin/tim", label: "Tim" },
  { href: "/admin/pemain", label: "Pemain" },
  { href: "/admin/akun", label: "Akun" },
  { href: "/admin/transfer", label: "Transfer" },
  { href: "/admin/patungan", label: "Patungan" },
  { href: "/admin/agenda", label: "Kegiatan" },
];

export function AdminNav({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Navigasi admin" className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-4 md:px-6">
        <span className="mr-1 hidden font-display sm:block text-xl font-semibold text-ondark">
          Admin
        </span>
        <ul className="-mx-1.5 flex flex-wrap sm:mx-0">
          {ITEMS.map(({ href, label }) => {
            const isActive = pathname === href;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-11 items-center border-b-4 px-1.5 pt-1 text-sm sm:text-base sm:px-3 active:opacity-70 ${
                    isActive
                      ? "border-white font-semibold"
                      : "border-transparent font-medium hover:border-ondark"
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
        <form
          action={logout}
          className="-mx-1.5 flex grow items-center justify-between gap-x-2 sm:mx-0 sm:justify-end"
        >
          <span className="min-w-0 truncate px-1.5 text-sm text-ondark sm:px-0 sm:text-base">
            {adminName}
          </span>
          <LogoutButton />
        </form>
      </div>
    </nav>
  );
}
