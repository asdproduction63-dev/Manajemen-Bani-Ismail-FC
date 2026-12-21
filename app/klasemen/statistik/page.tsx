import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { PageHero } from "@/components/page-hero";
import { keeperRows, RankTable, scorerRows } from "@/components/player-stats";
import { getKeeperStats, getPlayerStats } from "@/lib/data/players";

export const metadata: Metadata = { title: "Top skor dan assist" };

function Empty({ title, children }: { title: string; children: string }) {
  return (
    <div className="border-y border-line py-6">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-muted">{children}</p>
    </div>
  );
}

async function StatsContent() {
  // Data dibaca saat permintaan masuk, bukan saat build.
  await connection();
  const [stats, keepers] = await Promise.all([
    getPlayerStats(),
    getKeeperStats(),
  ]);

  if (!stats) {
    return (
      <Empty title="Musim belum dimulai.">
        Statistik muncul di sini setelah admin membuka musim baru.
      </Empty>
    );
  }

  const scorers = stats.filter(({ goals }) => goals > 0);
  const assists = stats
    .filter(({ assists }) => assists > 0)
    .toSorted(
      (a, b) =>
        b.assists - a.assists ||
        b.goals - a.goals ||
        a.name.localeCompare(b.name, "id"),
    );
  const keeperList = keepers ?? [];

  return (
    <>
      <nav aria-label="Kategori" className="mb-2 flex flex-wrap gap-x-6">
        {[
          ["#top-skor", "Top skor"],
          ["#top-assist", "Top assist"],
          ["#clean-sheet", "Clean sheet"],
        ].map(([href, label]) => (
          <a
            key={href}
            href={href}
            className="inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
          >
            {label}
          </a>
        ))}
      </nav>

      <section
        id="top-skor"
        aria-labelledby="judul-skor"
        className="mt-8 scroll-mt-20"
      >
        <h2 id="judul-skor" className="mb-4 title-section">
          Top skor
        </h2>
        {scorers.length > 0 ? (
          <RankTable
            caption="Top skor, diurutkan dari gol terbanyak lalu assist"
            headers={["Gol", "Assist"]}
            rows={scorerRows(scorers)}
          />
        ) : (
          <Empty title="Belum ada gol yang tercatat.">
            Daftar ini terisi sendiri setelah admin mencatat pencetak gol di
            laga yang selesai.
          </Empty>
        )}
      </section>

      <section
        id="top-assist"
        aria-labelledby="judul-assist"
        className="mt-14 scroll-mt-20"
      >
        <h2 id="judul-assist" className="mb-4 title-section">
          Top assist
        </h2>
        {assists.length > 0 ? (
          <RankTable
            caption="Top assist, diurutkan dari assist terbanyak lalu gol"
            headers={["Assist", "Gol"]}
            rows={scorerRows(assists).map((row) => ({
              ...row,
              values: [row.values[1], row.values[0]],
            }))}
          />
        ) : (
          <Empty title="Belum ada assist yang tercatat.">
            Assist terisi saat admin memilih pemberi assist untuk sebuah gol.
          </Empty>
        )}
      </section>

      <section
        id="clean-sheet"
        aria-labelledby="judul-cs"
        className="mt-14 scroll-mt-20"
      >
        <h2 id="judul-cs" className="mb-4 title-section">
          Clean sheet
        </h2>
        {keeperList.length > 0 ? (
          <>
            <RankTable
              caption="Clean sheet kiper, diurutkan dari clean sheet terbanyak lalu laga"
              nameHeader="Kiper"
              headers={["CS", "Main"]}
              rows={keeperRows(keeperList)}
            />
            <p className="mt-4 max-w-prose text-sm text-muted">
              CS berarti laga selesai tanpa kebobolan. Kiper diambil dari tanda
              GK di susunan series pada tanggal laga.
            </p>
          </>
        ) : (
          <Empty title="Belum ada kiper yang tercatat.">
            Clean sheet dihitung setelah admin memberi tanda GK di susunan
            series dan laganya selesai.
          </Empty>
        )}
      </section>
    </>
  );
}

export default function StatsPage() {
  return (
    <>
      <PageHero title="Top skor & assist">
        Terisi sendiri dari pencetak gol yang dicatat admin di setiap laga.
      </PageHero>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <Link
          href="/klasemen"
          className="mb-4 inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
        >
          Kembali ke klasemen
        </Link>
        <Suspense
          fallback={
            <div role="status" className="mt-4">
              <p className="sr-only">Memuat statistik</p>
              <div aria-hidden="true" className="space-y-3">
                <div className="h-9 w-40 bone" />
                <div className="h-13 bone" />
                <div className="h-13 bone" />
                <div className="h-13 bone" />
              </div>
            </div>
          }
        >
          <StatsContent />
        </Suspense>
      </div>
    </>
  );
}
