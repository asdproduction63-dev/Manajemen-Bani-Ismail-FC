import type { ReactNode } from "react";

/** Kepala halaman biru tua dengan tepi bawah miring, motif seluruh situs. */
export function PageHero({
  title,
  children,
}: {
  title: string;
  /** Kalimat pengantar di bawah judul. */
  children?: ReactNode;
}) {
  return (
    <div className="hero-cut bg-navy text-white">
      <div className="mx-auto max-w-4xl px-4 pt-8 pb-14 sm:px-6 sm:pt-12 sm:pb-20">
        {/* Ukuran sama dengan title-page, warnanya putih. */}
        <h1 className="font-display text-5xl leading-[0.9] font-bold break-words uppercase italic sm:text-7xl">
          {title}
        </h1>
        {children ? (
          <p className="mt-3 max-w-prose text-lg text-ondark">{children}</p>
        ) : null}
      </div>
    </div>
  );
}

/** Kerangka kepala halaman, untuk dipakai saat halaman dimuat. */
export function PageHeroSkeleton() {
  return (
    <div aria-hidden="true" className="hero-cut bg-navy">
      <div className="mx-auto max-w-4xl space-y-4 px-4 pt-8 pb-14 sm:px-6 sm:pt-12 sm:pb-20">
        <div className="bone-dark h-12 w-56 sm:h-16 sm:w-80" />
        <div className="bone-dark h-5 w-full max-w-md" />
      </div>
    </div>
  );
}
