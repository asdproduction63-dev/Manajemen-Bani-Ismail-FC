import type { Metadata } from "next";
import { Suspense } from "react";

import { AgendaManager } from "@/components/admin/agenda-manager";
import { requireAdminPage } from "@/lib/auth/demo-session";
import { mockAgendaItems } from "@/lib/data/mock-agenda";
import { todayInJakarta } from "@/lib/format";

export const metadata: Metadata = { title: "Kelola kegiatan" };

// TODO: baca dari database setelah layar admin dihubungkan ke API. Sampai itu
// ada, halaman ini hanya memakai data contoh dan tidak menyimpan apa pun.
async function AgendaAdminContent() {
  await requireAdminPage();
  const today = todayInJakarta();
  return <AgendaManager initialItems={mockAgendaItems(today)} today={today} />;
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
                <div className="h-14 w-72 max-w-full rounded-[4px] bg-tint" />
                <div className="h-24 rounded-[4px] bg-tint" />
                <div className="h-24 rounded-[4px] bg-tint" />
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
