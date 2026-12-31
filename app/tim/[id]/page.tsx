import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { FixtureList } from "@/components/fixture-list";
import { PageSkeleton } from "@/components/page-skeleton";
import { ResultList } from "@/components/result-list";
import { TeamColor } from "@/components/team-label";
import { TeamStats } from "@/components/team-stats";
import { getTeamProfile } from "@/lib/data/league";
import { fixtureFilterHref } from "@/lib/fixture-filter";

const sectionTitle = "mb-4 title-section";

export async function generateMetadata({
  params,
}: PageProps<"/tim/[id]">): Promise<Metadata> {
  const profile = await getTeamProfile((await params).id);
  return { title: profile?.standing.team.name ?? "Tim tidak ditemukan" };
}

async function TeamDetail({ id }: { id: string }) {
  await connection();
  const profile = await getTeamProfile(id);
  if (!profile) notFound();

  const { standing, ownGoals, upcoming, results } = profile;
  const { team } = standing;
  const moreLink =
    "mt-4 inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4";

  return (
    <>
      <section className="hero-cut bg-navy pb-7 text-white sm:pb-12">
        <div className="mx-auto max-w-6xl px-4 pt-1 sm:px-6">
          <Link
            href="/klasemen"
            className="-ml-1 inline-flex min-h-11 items-center gap-1 px-1 text-sm font-semibold text-ondark underline-offset-4 hover:underline"
          >
            <span aria-hidden="true">←</span> Klasemen
          </Link>
        </div>
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-x-8 gap-y-4 px-4 pt-3 pb-8 sm:px-6 sm:pb-12">
          <div className="min-w-0">
            <h1 className="flex items-center gap-3 font-display text-[clamp(2.5rem,9vw,4.5rem)] leading-[0.9] font-bold uppercase italic">
              <TeamColor color={standing.team.color} />
              <span className="min-w-0 break-words">{standing.team.name}</span>
            </h1>
            <p className="mt-2 text-lg text-ondark">
              {standing.played > 0
                ? `Peringkat ${standing.position} klasemen`
                : "Belum pernah bermain musim ini"}
            </p>
          </div>
          <p className="font-display text-2xl font-semibold">
            <span className="text-6xl leading-none font-bold tabular-nums">
              {standing.points}
            </span>{" "}
            poin
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-2 lg:gap-14">
        <section aria-labelledby="judul-statistik">
          <h2 id="judul-statistik" className={sectionTitle}>
            Statistik
          </h2>
          <TeamStats standing={standing} ownGoals={ownGoals} />
        </section>
        <section aria-labelledby="judul-jadwal-tim">
          <h2 id="judul-jadwal-tim" className={sectionTitle}>
            Jadwal
          </h2>
          <FixtureList
            matches={upcoming}
            emptyText={`${team.name} belum punya jadwal lagi musim ini.`}
          />
          {upcoming.length > 0 ? (
            <Link
              href={fixtureFilterHref({ teamId: team.id, status: "semua" })}
              className={moreLink}
            >
              Jadwal lengkap {team.name}
            </Link>
          ) : null}
        </section>
      </div>

      <section aria-labelledby="judul-hasil-tim" className="bg-tint">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <h2 id="judul-hasil-tim" className={sectionTitle}>
            Hasil
          </h2>
          <ResultList
            matches={results}
            emptyText={`${team.name} belum menyelesaikan pertandingan musim ini.`}
          />
          {results.length > 0 ? (
            <Link href="/hasil" className={moreLink}>
              Semua hasil liga
            </Link>
          ) : null}
        </div>
      </section>
    </>
  );
}

export default function TeamPage({ params }: PageProps<"/tim/[id]">) {
  return (
    <>
      <Suspense fallback={<PageSkeleton label="Memuat statistik tim" />}>
        {params.then(({ id }) => (
          <TeamDetail id={id} />
        ))}
      </Suspense>
    </>
  );
}
