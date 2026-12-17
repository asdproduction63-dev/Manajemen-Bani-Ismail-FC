import { SITE_NAME } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="bg-navy text-ondark">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <p className="font-display text-xl font-bold text-white">{SITE_NAME}</p>
        <p className="mt-1 max-w-prose">Semua jam dalam WIB.</p>
      </div>
    </footer>
  );
}
