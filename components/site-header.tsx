import Link from "next/link";
import { Suspense } from "react";
import { SiteNav } from "@/components/site-nav";
import { Wordmark } from "@/components/wordmark";

/** Pintu masuk area pemain: daftar akun, ikut series, dan tarik nama. */
function PlayerAreaLink({ className }: { className: string }) {
  return (
    <Link
      href="/pemain"
      className={`min-h-11 items-center rounded-[4px] border-2 border-navy px-3 font-semibold text-navy hover:bg-tint active:opacity-70 ${className}`}
    >
      Area pemain
    </Link>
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
          <PlayerAreaLink className="flex md:hidden" />
        </div>
        <div className="flex items-center gap-4">
          <Suspense fallback={<div className="hidden md:block md:h-16" />}>
            <SiteNav />
          </Suspense>
          <PlayerAreaLink className="hidden md:flex" />
        </div>
      </div>
    </header>
  );
}
