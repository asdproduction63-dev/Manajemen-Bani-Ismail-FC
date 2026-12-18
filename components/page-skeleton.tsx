import { PageHeroSkeleton } from "@/components/page-hero";

/** Kerangka halaman detail: kepala biru tua lalu beberapa baris isi. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status">
      <p className="sr-only">{label}</p>
      <PageHeroSkeleton />
      <div
        aria-hidden="true"
        className="mx-auto max-w-4xl space-y-3 px-4 py-8 sm:px-6"
      >
        <div className="bone h-11" />
        <div className="bone h-11" />
        <div className="bone h-11" />
      </div>
    </div>
  );
}
