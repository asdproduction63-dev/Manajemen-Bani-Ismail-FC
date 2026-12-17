import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { MatchDays } from "@/components/match-days";
import { FixtureFilters } from "@/components/jadwal/fixture-filters";
import { getFixtures } from "@/lib/data/fixtures";
import {
  DEFAULT_FIXTURE_FILTER,
  emptyFixtureMessage,
  FIXTURE_STATUS_OPTIONS,
  fixtureFilterHref,
  parseFixtureFilter,
} from "@/lib/fixture-filter";

export const metadata: Metadata = { title: "Jadwal pertandingan" };

async function FixturesContent({
  searchParams,
}: {
  searchParams: PageProps<"/jadwal">["searchParams"];
}) {
  // Data dibaca saat permintaan masuk, bukan saat build.
  await connection();
  const data = await getFixtures(parseFixtureFilter(await searchParams));

  if (!data) {
    return (
      <>
        <p className="mt-1 text-lg text-muted">Musim belum dimulai</p>
        <p className="mt-8 border-y border-line py-6 text-muted">
          Belum ada jadwal pertandingan. Jadwal muncul di sini setelah admin
          menambahkannya.
        </p>
      </>
    );
  }

  const { seasonName, teams, filter, matches } = data;
  const isFiltered =
    filter.teamId !== DEFAULT_FIXTURE_FILTER.teamId ||
    filter.status !== DEFAULT_FIXTURE_FILTER.status;
  const team = teams.find((item) => item.id === filter.teamId);
  const status = FIXTURE_STATUS_OPTIONS.find((item) => item.value === filter.status)!;
  const summary = [
    `${matches.length} laga`,
    team ? team.name : null,
    filter.status !== DEFAULT_FIXTURE_FILTER.status ? status.label.toLowerCase() : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <>
      <p className="mt-1 text-lg text-muted">{seasonName}</p>
      <div className="mt-6 border-y border-line py-4">
        <FixtureFilters teams={teams} filter={filter} />
      </div>
      <p role="status" className="mt-4 text-sm text-muted">
        {summary}
      </p>
      <div className="mt-4">
        {matches.length > 0 ? (
          <>
            <MatchDays matches={matches} />
            <p className="mt-4 text-sm text-muted">
              Tim kandang di kiri. Semua jam dalam WIB.
            </p>
          </>
        ) : (
          <div className="border-y border-line py-6">
            <p className="font-semibold">
              {emptyFixtureMessage(filter.status, team?.name ?? null)}
            </p>
            {isFiltered ? (
              <Link
                // Pilihan status saja yang dilepas bila tim dipilih, supaya jadwal tim itu yang tampil.
                href={fixtureFilterHref(
                  team && filter.status !== DEFAULT_FIXTURE_FILTER.status
                    ? { teamId: team.id, status: DEFAULT_FIXTURE_FILTER.status }
                    : DEFAULT_FIXTURE_FILTER,
                )}
                scroll={false}
                className="mt-1 inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
              >
                {team && filter.status !== DEFAULT_FIXTURE_FILTER.status
                  ? `Lihat semua jadwal ${team.name}`
                  : "Lihat semua jadwal"}
              </Link>
            ) : (
              <p className="mt-1 text-muted">
                Jadwal muncul di sini setelah admin menambahkannya.
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}

export default function FixturesPage({ searchParams }: PageProps<"/jadwal">) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="font-display text-5xl leading-none font-bold text-navy sm:text-6xl">
        Jadwal
      </h1>
      <Suspense
        fallback={
          <div role="status" className="mt-9">
            <p className="sr-only">Memuat jadwal</p>
            <div aria-hidden="true" className="space-y-3">
              <div className="h-6 w-48 rounded-[4px] bg-tint" />
              <div className="grid grid-cols-2 gap-3 border-y border-line py-4 sm:grid-cols-[1fr_1fr_6rem]">
                <div className="h-16 rounded-[4px] bg-tint" />
                <div className="h-16 rounded-[4px] bg-tint" />
              </div>
              <div className="h-14 rounded-[4px] bg-tint" />
              <div className="h-14 rounded-[4px] bg-tint" />
              <div className="h-14 rounded-[4px] bg-tint" />
            </div>
          </div>
        }
      >
        <FixturesContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
