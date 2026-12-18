import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHero } from "@/components/page-hero";

import { MatchDays } from "@/components/match-days";
import { getResults } from "@/lib/data/results";

export const metadata: Metadata = { title: "Hasil pertandingan" };

async function ResultsContent() {
  // Data dibaca saat permintaan masuk, bukan saat build.
  await connection();
  const data = await getResults();
  const finished =
    data?.matches.filter((m) => m.status === "finished").length ?? 0;
  const cancelled = (data?.matches.length ?? 0) - finished;

  return (
    <>
      <p className="mt-1 text-lg text-muted">
        {data?.seasonName ?? "Musim belum dimulai"}
      </p>
      <div className="mt-8">
        {data && data.matches.length > 0 ? (
          <>
            <p role="status" className="mb-4 text-sm text-muted">
              {[
                `${finished} laga selesai`,
                cancelled ? `${cancelled} dibatalkan` : null,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
            <MatchDays matches={data.matches} />
            <p className="mt-4 text-sm text-muted">
              Tim kandang di kiri. Laga yang dibatalkan tidak dihitung di
              klasemen.
            </p>
          </>
        ) : (
          <div className="border-y border-line py-6">
            <p className="font-semibold">
              Belum ada pertandingan yang selesai.
            </p>
            <p className="mt-1 text-muted">
              Skor akhir muncul di sini setelah admin memasukkan hasil laga.
            </p>
            {data ? (
              <Link
                href="/jadwal"
                className="mt-1 inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
              >
                Lihat jadwal pertandingan
              </Link>
            ) : null}
          </div>
        )}
      </div>
    </>
  );
}

export default function ResultsPage() {
  return (
    <>
      <PageHero title="Hasil" />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <Suspense
          fallback={
            <div role="status" className="mt-9">
              <p className="sr-only">Memuat hasil pertandingan</p>
              <div aria-hidden="true" className="space-y-3">
                <div className="h-6 w-48 bone" />
                <div className="h-14 bone" />
                <div className="h-14 bone" />
                <div className="h-14 bone" />
              </div>
            </div>
          }
        >
          <ResultsContent />
        </Suspense>
      </div>
    </>
  );
}
