import Link from "next/link";
import { formatTime } from "@/lib/format";
import { visibleScore } from "@/lib/match-status";
import type { Match, Team } from "@/lib/types";

function TeamName({ team, isLink }: { team: Team; isLink: boolean }) {
  const name = (
    <>
      <span className="sm:hidden">{team.shortName}</span>
      <span className="hidden sm:inline">{team.name}</span>
    </>
  );

  if (!isLink) return name;
  return (
    <Link
      href={`/tim/${team.id}`}
      className="inline-block min-h-11 max-w-full py-1.5 break-words underline decoration-2 underline-offset-8 hover:decoration-4 active:opacity-70"
    >
      {name}
    </Link>
  );
}

const nameClass =
  "min-w-0 font-display font-bold italic leading-[0.95] break-words";

/** Kata terpanjang yang masih muat di samping lingkaran dengan huruf besar. */
const LONG_WORD = 8;

/** Kedua tim memakai ukuran sama, mengecil bila salah satu namanya berkata panjang. */
function nameSize({ homeTeam, awayTeam }: Match) {
  const words = [homeTeam, awayTeam].flatMap((team) =>
    `${team.name} ${team.shortName}`.split(/\s+/),
  );
  return words.some((word) => word.length > LONG_WORD)
    ? "text-[clamp(1rem,4.5vw,3rem)]"
    : "text-[clamp(1.75rem,7vw,4.5rem)]";
}

const centerClass =
  "font-display text-2xl font-bold leading-none tabular-nums sm:text-5xl";

/**
 * Dua tim dipisah lingkaran dan garis tengah lapangan. Lingkaran berisi jam
 * untuk laga terjadwal, atau skor untuk laga berjalan dan selesai.
 */
export function MatchFaceOff({
  match,
  tone,
  linkTeams = false,
}: {
  match: Match;
  tone: "navy" | "light";
  /** Matikan bila komponen ini sudah berada di dalam link. */
  linkTeams?: boolean;
}) {
  const score = visibleScore(match);
  const size = nameSize(match);
  const line = tone === "navy" ? "bg-white/30" : "bg-navy/30";
  const circle =
    tone === "navy" ? "border-white bg-navy" : "border-navy bg-tint";

  return (
    <div className="relative grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 py-4 sm:gap-8 sm:py-6">
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 ${line}`}
      />
      <p className={`text-right ${nameClass} ${size}`}>
        <TeamName team={match.homeTeam} isLink={linkTeams} />
      </p>
      <p
        className={`relative grid size-20 place-content-center rounded-full border-2 text-center sm:size-36 ${circle}`}
      >
        {score ? (
          <>
            <span className="sr-only">
              {`skor ${score.home} lawan ${score.away}`}
            </span>
            <span aria-hidden="true" className={centerClass}>
              {score.home} - {score.away}
            </span>
          </>
        ) : match.status === "cancelled" ? (
          <>
            <span className="font-display text-xl font-bold leading-none sm:text-4xl">
              Batal
            </span>
            <span className="text-sm sm:text-base">
              <span className="sr-only">semula pukul </span>
              <span className="line-through">
                {formatTime(match.matchDate)}
              </span>
            </span>
          </>
        ) : (
          <>
            <span className="sr-only">melawan, mulai pukul </span>
            <time dateTime={match.matchDate} className={centerClass}>
              {formatTime(match.matchDate)}
            </time>
            <span className="text-sm sm:text-base">WIB</span>
          </>
        )}
      </p>
      <p className={`${nameClass} ${size}`}>
        <TeamName team={match.awayTeam} isLink={linkTeams} />
      </p>
    </div>
  );
}
