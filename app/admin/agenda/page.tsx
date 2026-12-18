import type { Metadata } from "next";
import { Suspense } from "react";

import { AgendaManager } from "@/components/admin/agenda-manager";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { getAgendaItems } from "@/lib/data/agenda";
import { todayInJakarta } from "@/lib/format";

export const metadata: Metadata = { title: "Kelola kegiatan" };

async function AgendaAdminContent() {
  await requireAdminPage();
  return (
    <AgendaManager
      initialItems={await getAgendaItems()}
      today={todayInJakarta()}
    />
  );
}

export default function AgendaAdminPage() {
  return (
    <>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <Suspense
          fallback={
            <div role="status">
              <p className="sr-only">Memuat kegiatan</p>
              <div aria-hidden="true" className="space-y-4">
                <div className="h-14 w-72 max-w-full bone" />
                <div className="h-24 bone" />
                <div className="h-24 bone" />
              </div>
            </div>
          }
        >
          <AgendaAdminContent />
        </Suspense>
      </div>
    </>
  );
}
