import { MatchFaceOff } from "@/components/match-face-off";
import Link from "next/link";
import { formatDay } from "@/lib/format";
import type { Match } from "@/lib/types";

export function FeaturedMatch({
  match,
  seasonName,
}: {
  match: Match | null;
  seasonName: string;
}) {
  return (
    <section
      aria-labelledby="laga-sorotan"
      className="hero-cut bg-navy pb-7 text-white sm:pb-12"
    >
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 id="laga-sorotan" className="text-lg font-semibold">
            {match?.status === "live"
              ? "Sedang berlangsung"
              : "Laga berikutnya"}
          </h2>
          <p className="text-ondark">{seasonName}</p>
        </div>

        {match ? (
          <Link
            href={`/pertandingan/${match.id}`}
            className="group mt-2 block active:opacity-80"
          >
            <div>
              <MatchFaceOff match={match} tone="navy" />
            </div>
            <p className="border-t-2 border-white/30 py-3 text-center underline-offset-4 group-hover:underline sm:py-4">
              {formatDay(match.matchDate)}
              {match.venue ? `, ${match.venue}` : ""}
            </p>
          </Link>
        ) : (
          <p className="max-w-prose pt-2 pb-8 text-ondark">
            Belum ada pertandingan yang dijadwalkan. Laga berikutnya muncul di
            sini setelah admin menambahkan jadwal.
          </p>
        )}
      </div>
    </section>
  );
}
