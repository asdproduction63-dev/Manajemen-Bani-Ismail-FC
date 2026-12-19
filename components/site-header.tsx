import Link from "next/link";
import { Suspense } from "react";

import { AccountBadge, PlayerAreaLink } from "@/components/account-badge";
import { SiteNav } from "@/components/site-nav";
import { Wordmark } from "@/components/wordmark";

/** Tombol akun; selama sesi dibaca tampil sebagai tombol Area pemain biasa. */
function Account({ className }: { className: string }) {
  return (
    <Suspense fallback={<PlayerAreaLink className={className} />}>
      <AccountBadge className={className} />
    </Suspense>
  );
}

export function SiteHeader() {
  return (
    // Di HP menu ada di bawah layar, jadi kepala ini ikut tergulir.
    <header className="z-10 border-b border-line bg-white text-navy md:sticky md:top-0">
      <div className="mx-auto flex max-w-6xl flex-col px-4 md:flex-row md:items-center md:justify-between md:px-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="flex h-14 items-center self-start active:opacity-70 md:h-16"
          >
            <Wordmark />
          </Link>
          <Account className="flex md:hidden" />
        </div>
        <div className="flex items-center gap-4">
          <Suspense fallback={<div className="hidden md:block md:h-16" />}>
            <SiteNav />
          </Suspense>
          <Account className="hidden md:flex" />
        </div>
      </div>
    </header>
  );
}
