import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { WaitlistManager } from "@/components/admin/waitlist-manager";
import { requireAdminPage } from "@/lib/auth/admin-page";
import { getDb } from "@/lib/db";
import { querySeriesList } from "@/lib/db/queries/series";
import { queryTeams } from "@/lib/db/queries/teams";
import { queryLineupCounts, queryWaitlist } from "@/lib/db/queries/waitlist";
import { formatLongDay, todayInJakarta } from "@/lib/format";
import { parseId } from "@/lib/id";

export const metadata: Metadata = { title: "Daftar tunggu" };

// Props dibaca setelah penjaga admin, supaya tanpa sesi tidak ada yang tersentuh.
async function WaitlistContent(props: {
  searchParams: PageProps<"/admin/daftar-tunggu">["searchParams"];
}) {
  await requireAdminPage();
  await connection();
  const db = getDb();
  const [list, teams] = await Promise.all([
    querySeriesList(db),
    queryTeams(db),
  ]);
  if (list.length === 0) {
    return (
      <>
        <h1 className="title-page">Daftar tunggu</h1>
        <div className="mt-6 border-y border-line py-6">
          <p className="font-semibold">Belum ada info series.</p>
          <p className="mt-1 text-muted">
            Buat dulu di menu Series supaya pemain bisa mendaftar ikut.
          </p>
        </div>
      </>
    );
  }
  const raw = (await props.searchParams).series;
  const requested = parseId(typeof raw === "string" ? raw : "");
  const today = todayInJakarta();
  // Bawaan: series terdekat yang belum lewat, selain itu yang terbaru.
  const upcoming = [...list]
    .filter((item) => item.playDate >= today)
    .sort((a, b) => a.playDate.localeCompare(b.playDate))[0];
  const series =
    list.find((item) => item.id === requested) ?? upcoming ?? list[0];
  const [entries, counts] = await Promise.all([
    queryWaitlist(db, series.id),
    queryLineupCounts(db, series.id),
  ]);
  return (
    <WaitlistManager
      series={{
        id: series.id,
        title: series.title,
        dateLabel: formatLongDay(series.startAt),
      }}
      seriesList={[...list]
        .sort((a, b) => a.playDate.localeCompare(b.playDate))
        .map(({ id, title }) => ({ id, title }))}
      teams={teams}
      entries={entries}
      counts={counts}
    />
  );
}

export default function WaitlistPage(props: PageProps<"/admin/daftar-tunggu">) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <Suspense
        fallback={
          <div role="status">
            <p className="sr-only">Memuat daftar tunggu</p>
            <div aria-hidden="true" className="space-y-4">
              <div className="h-14 w-72 max-w-full bone" />
              <div className="h-24 bone" />
              <div className="h-24 bone" />
            </div>
          </div>
        }
      >
        {/* Tes penjaga admin merender halaman tanpa props. */}
        <WaitlistContent searchParams={props?.searchParams} />
      </Suspense>
    </div>
  );
}
