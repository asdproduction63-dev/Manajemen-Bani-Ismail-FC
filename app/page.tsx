import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminPanel } from "@/components/beranda/admin-panel";
import { FeaturedMatch } from "@/components/beranda/featured-match";
import { FixtureList } from "@/components/fixture-list";
import { HomeSkeleton } from "@/components/beranda/home-skeleton";
import { InstallApp } from "@/components/beranda/install-app";
import { Posts } from "@/components/beranda/posts";
import { ResultList } from "@/components/result-list";
import { SeriesTeaser } from "@/components/series-info";
import { StandingsTable } from "@/components/standings-table";
import { getHomeData } from "@/lib/data/home";
import { getNextSeries } from "@/lib/data/series";
import { todayInJakarta } from "@/lib/format";
import { POSTS } from "@/lib/posts";
import { SITE_NAME } from "@/lib/site";

const sectionTitle = "mb-4 title-section";

async function HomeContent() {
  // Data dibaca saat permintaan masuk, bukan saat build.
  await connection();
  const [data, series] = await Promise.all([
    getHomeData(),
    getNextSeries(todayInJakarta()),
  ]);

  if (!data) {
    return (
      <>
        <section className="hero-cut bg-navy pb-7 text-white sm:pb-12">
          <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
            <h2 className="font-display text-3xl leading-none font-bold uppercase italic sm:text-4xl">
              Musim belum dimulai
            </h2>
            <p className="mt-3 max-w-prose text-ondark">
              Klasemen, jadwal, dan hasil pertandingan muncul di sini setelah
              admin membuka musim baru.
            </p>
          </div>
        </section>
        <Posts posts={POSTS} />
      </>
    );
  }

  const { seasonName, featured, standings, upcoming, results } = data;

  return (
    <>
      <FeaturedMatch match={featured} seasonName={seasonName} />
      <Suspense fallback={null}>
        <AdminPanel />
      </Suspense>
      <InstallApp />
      {series ? <SeriesTeaser board={series} /> : null}
      <Posts posts={POSTS} />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-2 lg:gap-14">
        <section id="klasemen" aria-labelledby="judul-klasemen">
          <h2 id="judul-klasemen" className={sectionTitle}>
            Klasemen
          </h2>
          <StandingsTable compact rows={standings} />
          <Link
            href="/klasemen"
            className="mt-4 inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            Lihat klasemen lengkap
          </Link>
        </section>

        <section id="jadwal" aria-labelledby="judul-jadwal">
          <h2 id="judul-jadwal" className={sectionTitle}>
            Jadwal
          </h2>
          <FixtureList matches={upcoming} />
          <Link
            href="/jadwal"
            className="mt-4 inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            Lihat semua jadwal
          </Link>
        </section>
      </div>

      <section id="hasil" aria-labelledby="judul-hasil" className="bg-tint">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
          <h2 id="judul-hasil" className={sectionTitle}>
            Hasil terakhir
          </h2>
          <ResultList highlightLatest matches={results} />
          {results.length > 0 ? (
            <Link
              href="/hasil"
              className="mt-4 inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
            >
              Lihat semua hasil
            </Link>
          ) : null}
        </div>
      </section>
    </>
  );
}

export default function HomePage() {
  return (
    <>
      <h1 className="sr-only">Klasemen dan jadwal {SITE_NAME}</h1>
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent />
      </Suspense>
    </>
  );
}
