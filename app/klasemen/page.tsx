import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHero } from "@/components/page-hero";
import { Posts } from "@/components/beranda/posts";

import { PlayerStats } from "@/components/player-stats";
import { StandingsTable } from "@/components/standings-table";
import { TransferList, WindowNote } from "@/components/transfers";
import { getKeeperStats, getPlayerStats } from "@/lib/data/players";
import { getStandings } from "@/lib/data/standings";
import { getTransferBoard } from "@/lib/data/transfers";
import { getDb } from "@/lib/db";
import { queryTransferWindow } from "@/lib/db/queries/transfers";
import { POSTS } from "@/lib/posts";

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

async function PlayerStatsContent() {
  await connection();
  const [stats, keepers] = await Promise.all([
    getPlayerStats(),
    getKeeperStats(),
  ]);
  // Tanpa musim aktif, bagian klasemen di atas sudah menjelaskannya.
  if (!stats) return null;
  return (
    <section aria-labelledby="judul-pemain" className="mt-14">
      <h2 id="judul-pemain" className="mb-4 title-section">
        Pemain
      </h2>
      <PlayerStats stats={stats} keepers={keepers ?? []} />
      <Link
        href="/klasemen/statistik"
        className="mt-4 inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
      >
        Lihat top skor, top assist, dan clean sheet
      </Link>
    </section>
  );
}

async function TransferContent() {
  await connection();
  const [board, window] = await Promise.all([
    getTransferBoard(),
    queryTransferWindow(getDb(), new Date()),
  ]);
  if (!board) return null;
  return (
    <section aria-labelledby="judul-transfer" className="mt-14">
      <h2 id="judul-transfer" className="mb-4 title-section">
        Bursa transfer
      </h2>
      <div className="mb-6 bg-tint px-4 py-4 sm:px-6">
        <WindowNote window={window} />
      </div>
      {board.transfers.length > 0 ? (
        <TransferList transfers={board.transfers} />
      ) : (
        <p className="border-y border-line py-6 text-muted">
          Belum ada pemain yang pindah tim musim ini.
        </p>
      )}
    </section>
  );
}

export default function StandingsPage() {
  return (
    <>
      <PageHero title="Klasemen" />
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <Suspense
          fallback={
            <div role="status" className="mt-9">
              <p className="sr-only">Memuat klasemen</p>
              <div aria-hidden="true" className="space-y-3">
                <div className="h-6 w-48 bone" />
                <div className="h-13 bone" />
                <div className="h-13 bone" />
                <div className="h-13 bone" />
                <div className="h-13 bone" />
                <div className="h-13 bone" />
              </div>
            </div>
          }
        >
          <StandingsContent />
        </Suspense>
        <Suspense
          fallback={
            <div role="status" className="mt-14">
              <p className="sr-only">Memuat statistik pemain</p>
              <div aria-hidden="true" className="space-y-3">
                <div className="h-9 w-40 bone" />
                <div className="h-40 bone" />
                <div className="h-13 bone" />
                <div className="h-13 bone" />
              </div>
            </div>
          }
        >
          <PlayerStatsContent />
        </Suspense>
        <Posts
          posts={POSTS}
          title="Poster"
          autoOpen={false}
          className="mt-14"
        />
        <Suspense
          fallback={
            <div role="status" className="mt-14">
              <p className="sr-only">Memuat bursa transfer</p>
              <div aria-hidden="true" className="space-y-3">
                <div className="h-9 w-52 bone" />
                <div className="h-20 bone" />
              </div>
            </div>
          }
        >
          <TransferContent />
        </Suspense>
      </div>
    </>
  );
}
