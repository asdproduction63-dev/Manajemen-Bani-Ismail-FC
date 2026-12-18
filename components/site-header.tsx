import Link from "next/link";
import { Suspense } from "react";
import { SiteNav } from "@/components/site-nav";
import { Wordmark } from "@/components/wordmark";

export function SiteHeader() {
  return (
    // Di HP menu ada di bawah layar, jadi kepala ini ikut tergulir.
    <header className="z-10 border-b border-line bg-white text-navy md:sticky md:top-0">
      <div className="mx-auto flex max-w-6xl flex-col px-4 md:flex-row md:items-center md:justify-between md:px-6">
        <Link
          href="/"
          className="flex h-14 items-center self-start active:opacity-70 md:h-16"
        >
          <Wordmark />
        </Link>
        <Suspense fallback={<div className="hidden md:block md:h-16" />}>
          <SiteNav />
        </Suspense>
      </div>
    </header>
  );
}
