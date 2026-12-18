import type { ReactNode } from "react";

/** Ikon garis sederhana, sudut siku seperti marka lapangan. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      className="size-6"
    >
      {children}
    </svg>
  );
}

export const NAV_ITEMS: { href: string; label: string; icon: ReactNode }[] = [
  {
    href: "/klasemen",
    label: "Klasemen",
    // Tiga anak tangga podium.
    icon: (
      <Icon>
        <path d="M3 20h18M4 20v-6h5v6M9 20V8h6v12M15 20v-9h5v9" />
      </Icon>
    ),
  },
  {
    href: "/jadwal",
    label: "Jadwal",
    icon: (
      <Icon>
        <path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4" />
      </Icon>
    ),
  },
  {
    href: "/hasil",
    label: "Hasil",
    // Papan skor dua kolom.
    icon: (
      <Icon>
        <path d="M3 6h18v12H3zM12 6v12M7 10v4M15.5 10h2v4h-2" />
      </Icon>
    ),
  },
  {
    href: "/patungan",
    label: "Patungan",
    // Dompet.
    icon: (
      <Icon>
        <path d="M4 7h15v12H4zM4 7l11-3v3M15 13h1" />
      </Icon>
    ),
  },
  {
    href: "/agenda",
    label: "Agenda",
    // Daftar berbutir.
    icon: (
      <Icon>
        <path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1" />
      </Icon>
    ),
  },
];

/** Menu aktif juga untuk halaman di bawahnya, mis. /patungan/12. */
export function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}
