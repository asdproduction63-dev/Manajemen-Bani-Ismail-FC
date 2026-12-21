"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { logout } from "@/app/admin/actions";
import { LogoutButton } from "@/components/admin/logout-button";

/** Tiga menu yang dipakai tiap series; sisanya jarang dibuka, jadi dilipat. */
const MAIN = [
  { href: "/admin/pertandingan", label: "Skor & laga" },
  { href: "/admin/series", label: "Series" },
  { href: "/admin/daftar-tunggu", label: "Daftar tunggu" },
];

const MORE = [
  { href: "/admin/tim", label: "Tim" },
  { href: "/admin/pemain", label: "Pemain" },
  { href: "/admin/akun", label: "Akun" },
  { href: "/admin/transfer", label: "Transfer" },
  { href: "/admin/patungan", label: "Patungan" },
  { href: "/admin/agenda", label: "Kegiatan" },
];

const linkClass = (isActive: boolean) =>
  `flex min-h-11 items-center border-b-4 px-1.5 pt-1 text-sm sm:text-base sm:px-3 active:opacity-70 ${
    isActive
      ? "border-white font-semibold"
      : "border-transparent font-medium hover:border-ondark"
  }`;

function NavLinks({
  items,
  pathname,
}: {
  items: { href: string; label: string }[];
  pathname: string;
}) {
  return items.map(({ href, label }) => {
    const isActive = pathname === href;
    return (
      <li key={href}>
        <Link
          href={href}
          aria-current={isActive ? "page" : undefined}
          className={linkClass(isActive)}
        >
          {label}
        </Link>
      </li>
    );
  });
}

export function AdminNav({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  // Menu lain tetap terbuka selama admin berada di salah satu halamannya.
  const inMore = MORE.some(({ href }) => href === pathname);
  const showMore = isOpen || inMore;
  return (
    <nav aria-label="Navigasi admin" className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-2 px-4 md:px-6">
        <span className="mr-1 hidden font-display sm:block text-xl font-semibold text-ondark">
          Admin
        </span>
        <ul className="-mx-1.5 flex flex-wrap sm:mx-0">
          <li>
            <Link href="/" className={linkClass(false)}>
              Beranda
            </Link>
          </li>
          <NavLinks items={MAIN} pathname={pathname} />
          <li>
            <button
              type="button"
              aria-expanded={showMore}
              aria-controls="menu-admin-lain"
              disabled={inMore}
              onClick={() => setIsOpen(!isOpen)}
              className={`${linkClass(false)} cursor-pointer gap-1 disabled:cursor-default`}
            >
              Lainnya
              <span aria-hidden="true">{showMore ? "\u25B4" : "\u25BE"}</span>
            </button>
          </li>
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
      {showMore ? (
        <div className="border-t border-white/20">
          <ul
            id="menu-admin-lain"
            className="mx-auto flex max-w-6xl flex-wrap px-2.5 md:px-6"
          >
            <NavLinks items={MORE} pathname={pathname} />
          </ul>
        </div>
      ) : null}
    </nav>
  );
}
