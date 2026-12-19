import type { Metadata } from "next";
import { Suspense } from "react";

import { SeriesManager } from "@/components/admin/series-manager";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { getSeriesAdminData } from "@/lib/data/series";

export const metadata: Metadata = { title: "Kelola series" };

async function SeriesAdminContent() {
  await requireAdminPage();
  return <SeriesManager initial={await getSeriesAdminData()} />;
}

export default function SeriesAdminPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div role="status">
            <p className="sr-only">Memuat series</p>
            <div aria-hidden="true" className="space-y-4">
              <div className="h-14 w-72 max-w-full bone" />
              <div className="h-24 bone" />
              <div className="h-24 bone" />
            </div>
          </div>
        }
      >
        <SeriesAdminContent />
      </Suspense>
    </div>
  );
}
