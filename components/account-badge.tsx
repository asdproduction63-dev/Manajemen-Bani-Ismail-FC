import Link from "next/link";

import { getPageAdmin } from "@/lib/auth/admin-page";
import { getMemberSession } from "@/lib/auth/member";
import { getDb } from "@/lib/db";
import { findMemberProfile } from "@/lib/db/mutations/members";

const base =
  "min-h-11 items-center gap-2 rounded-[4px] border-2 border-navy px-2.5 font-semibold text-navy hover:bg-tint active:opacity-70";

/** Lingkaran berisi huruf depan nama, ditambah centang kecil tanda sudah masuk. */
function SignedInIcon({ name }: { name: string }) {
  return (
    <span aria-hidden="true" className="relative inline-flex">
      <span className="inline-flex size-7 items-center justify-center rounded-full bg-navy text-sm font-bold text-white uppercase">
        {name.trim().charAt(0) || "?"}
      </span>
      <svg
        viewBox="0 0 12 12"
        className="absolute -right-1 -bottom-1 size-3.5 rounded-full bg-white text-navy"
      >
        <circle cx="6" cy="6" r="5.25" fill="currentColor" />
        <path
          d="M3.5 6.2l1.7 1.6 3.3-3.4"
          fill="none"
          stroke="white"
          strokeWidth="1.5"
        />
      </svg>
    </span>
  );
}

/** Pintu ke area pemain; bila sudah masuk menampilkan nama dan ikon akun. */
export function PlayerAreaLink({ className }: { className: string }) {
  return (
    <Link href="/pemain" className={`${base} ${className}`}>
      Area pemain
    </Link>
  );
}

export async function AccountBadge({ className }: { className: string }) {
  const [admin, session] = await Promise.all([
    getPageAdmin(),
    getMemberSession(),
  ]);
  const profile = session
    ? await findMemberProfile(getDb(), session.userId)
    : null;

  if (profile?.role === "member") {
    const short = profile.name.split(" ")[0];
    return (
      <Link
        href="/pemain"
        aria-label={`Sudah masuk sebagai ${profile.name}. Buka Area pemain`}
        className={`${base} ${className}`}
      >
        <SignedInIcon name={profile.name} />
        <span className="max-w-28 truncate">{short}</span>
      </Link>
    );
  }
  if (admin) {
    return (
      <Link
        href="/admin/pertandingan"
        aria-label={`Sudah masuk sebagai admin ${admin}. Buka halaman admin`}
        className={`${base} ${className}`}
      >
        <SignedInIcon name={admin} />
        <span>Admin</span>
      </Link>
    );
  }
  return <PlayerAreaLink className={className} />;
}
