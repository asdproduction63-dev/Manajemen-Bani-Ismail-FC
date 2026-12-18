import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHero } from "@/components/page-hero";

import { AgendaFilter } from "@/components/agenda/agenda-filter";
import { AgendaList } from "@/components/agenda/agenda-list";
import { RefreshOnReturn } from "@/components/refresh-on-return";
import { groupAgenda } from "@/lib/agenda";
import { parseAgendaFilter } from "@/lib/agenda-filter";
import { getAgenda } from "@/lib/data/agenda";
import { todayInJakarta } from "@/lib/format";

export const metadata: Metadata = { title: "Agenda" };

async function AgendaContent({
  searchParams,
}: Pick<PageProps<"/agenda">, "searchParams">) {
  // "Hari ini" ditentukan saat permintaan masuk, bukan saat build.
  await connection();
  const today = todayInJakarta();
  const filter = parseAgendaFilter((await searchParams).jenis);
  const entries = (await getAgenda(today)).filter(
    (entry) => filter.kind === null || entry.kind === filter.kind,
  );

  return (
    <>
      <AgendaFilter active={filter.kind} />
      {entries.length > 0 ? (
        <AgendaList groups={groupAgenda(entries, today)} />
      ) : (
        <div className="border-y border-line py-6">
          <p className="font-semibold">{filter.empty}</p>
          {filter.kind ? (
            <Link
              href="/agenda"
              scroll={false}
              className="inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
            >
              Tampilkan semua agenda
            </Link>
          ) : (
            <p className="mt-1 text-muted">
              Jadwal laga, tenggat tagihan, dan kegiatan muncul di sini setelah
              admin menambahkannya.
            </p>
          )}
        </div>
      )}
    </>
  );
}

export default function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  return (
    <>
      <RefreshOnReturn />
      <PageHero title="Agenda">
        Pertandingan, batas bayar patungan, dan kegiatan liga dalam satu daftar.
      </PageHero>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <Suspense
          fallback={
            <div role="status">
              <p className="sr-only">Memuat agenda</p>
              <div aria-hidden="true" className="space-y-3">
                <div className="h-9 w-40 bone" />
                <div className="h-16 bone" />
                <div className="h-16 bone" />
                <div className="h-16 bone" />
              </div>
            </div>
          }
        >
          <AgendaContent searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}
