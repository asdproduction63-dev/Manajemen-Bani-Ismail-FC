import Link from "next/link";
import { Suspense } from "react";
import { SiteNav } from "@/components/site-nav";
import { SITE_NAME } from "@/lib/site";

export function SiteHeader() {
  return (
    // Di HP baris nama (3rem) ikut tergulir, hanya menu yang menempel.
    <header className="sticky -top-12 z-10 border-b border-line bg-white text-navy md:top-0">
      <div className="mx-auto flex max-w-6xl flex-col px-4 md:flex-row md:items-center md:justify-between md:px-6">
        <Link
          href="/"
          className="flex h-12 items-center font-display text-2xl leading-none font-bold active:opacity-70 md:h-16"
        >
          {SITE_NAME}
        </Link>
        <Suspense fallback={<div className="h-11 md:h-16" />}>
          <SiteNav />
        </Suspense>
      </div>
    </header>
  );
}
