import Link from "next/link";

import { ShareSite } from "@/components/share-site";
import { Wordmark } from "@/components/wordmark";

const footerLink =
  "-ml-1 inline-flex min-h-11 items-center px-1 text-sm font-semibold underline underline-offset-4 hover:text-white active:opacity-70";

export function SiteFooter() {
  return (
    <footer className="bg-navy text-ondark">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <Wordmark tone="dark" />
          <p className="mt-3 max-w-prose">Semua jam dalam WIB.</p>
        </div>
        <ShareSite />
        <nav
          aria-label="Tautan kaki halaman"
          className="flex flex-wrap gap-x-5 border-t border-white/15 pt-4 md:col-span-2"
        >
          <Link href="/syarat" className={footerLink}>
            Syarat dan ketentuan
          </Link>
          <Link href="/privasi" className={footerLink}>
            Kebijakan privasi
          </Link>
          <Link href="/masuk" className={footerLink}>
            Masuk admin
          </Link>
        </nav>
      </div>
    </footer>
  );
}
