import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { StandingsTable } from "@/components/standings-table";
import { getStandings } from "@/lib/data/standings";

export const metadata: Metadata = { title: "Klasemen" };

async function StandingsContent() {
  // Data dibaca saat permintaan masuk, bukan saat build.
  await connection();
  const data = await getStandings();

  if (!data) {
    return (
      <div className="mt-8 border-y border-line py-6">
        <p className="font-semibold">Musim belum dimulai.</p>
        <p className="mt-1 text-muted">
          Klasemen muncul di sini setelah admin membuka musim baru.
        </p>
      </div>
    );
  }

  // Setiap laga selesai tercatat pada dua tim.
  const finished =
    data.standings.reduce((total, row) => total + row.played, 0) / 2;

  return (
    <>
      <p className="mt-1 text-lg text-muted">{data.seasonName}</p>
      <div className="mt-8">
        {finished > 0 ? (
          <p className="mb-4 text-sm text-muted">
            Dihitung dari {finished} laga selesai
          </p>
        ) : null}
        <StandingsTable rows={data.standings} />
      </div>
      {data.standings.length > 0 ? (
        <section aria-labelledby="judul-aturan" className="mt-12 max-w-prose">
          <h2
            id="judul-aturan"
            className="font-display text-2xl font-bold text-navy"
          >
            Kalau poin sama
          </h2>
          <p className="mt-2">
            Posisi ditentukan berurutan oleh selisih gol, gol memasukkan, lalu
            nama tim menurut abjad. Laga yang sedang berlangsung atau dibatalkan
            tidak dihitung.
          </p>
        </section>
      ) : null}
    </>
  );
}

export default function StandingsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-display text-5xl leading-none font-bold text-navy sm:text-6xl">
        Klasemen
      </h1>
      <Suspense
        fallback={
          <div role="status" className="mt-9">
            <p className="sr-only">Memuat klasemen</p>
            <div aria-hidden="true" className="space-y-3">
              <div className="h-6 w-48 rounded-[4px] bg-tint" />
              <div className="h-13 rounded-[4px] bg-tint" />
              <div className="h-13 rounded-[4px] bg-tint" />
              <div className="h-13 rounded-[4px] bg-tint" />
              <div className="h-13 rounded-[4px] bg-tint" />
              <div className="h-13 rounded-[4px] bg-tint" />
            </div>
          </div>
        }
      >
        <StandingsContent />
      </Suspense>
    </div>
  );
}
