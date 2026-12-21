import Link from "next/link";
import type { ReactNode } from "react";

import { PageHero } from "@/components/page-hero";

/** Kerangka halaman aturan: judul, tanggal berlaku, lalu pasal-pasal bernomor. */
export function LegalPage({
  title,
  intro,
  updated,
  other,
  children,
}: {
  title: string;
  intro: string;
  /** Tanggal berlaku, ditulis lengkap. */
  updated: string;
  other: { href: string; label: string };
  children: ReactNode;
}) {
  return (
    <>
      <PageHero title={title}>{intro}</PageHero>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <p className="text-sm text-muted">Berlaku sejak {updated}</p>
        <div className="legal mt-6 space-y-10">{children}</div>
        <p className="mt-12 border-t border-line pt-6">
          Baca juga{" "}
          <Link
            href={other.href}
            className="font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            {other.label}
          </Link>
          .
        </p>
      </div>
    </>
  );
}

export function Clause({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="max-w-prose">
      <h2 id={id} className="font-display text-2xl font-bold text-navy">
        {title}
      </h2>
      <div className="mt-2 space-y-3 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </section>
  );
}
