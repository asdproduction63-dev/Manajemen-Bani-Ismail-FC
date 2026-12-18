import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="bg-navy text-ondark">
      <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-6 gap-y-2 px-4 py-8 sm:px-6">
        <div>
          <p className="font-display text-xl font-bold text-white">
            {SITE_NAME}
          </p>
          <p className="mt-1 max-w-prose">Semua jam dalam WIB.</p>
        </div>
        <Link
          href="/masuk"
          className="-ml-1 inline-flex min-h-11 items-center px-1 text-sm font-semibold underline underline-offset-4 hover:text-white active:opacity-70 sm:ml-0"
        >
          Masuk admin
        </Link>
      </div>
    </footer>
  );
}
