import { TeamColor } from "@/components/team-label";
import { bestPlayers } from "@/lib/best-players";
import type { PlayerStat } from "@/lib/types";

const count = (value: number, unit: string) => `${value} ${unit}`;

/**
 * Rincian per tim untuk pemain yang pernah pindah, mis. "Biru 1 gol; Hitam 1
 * gol, 2 assist". Kosong bila semua dicetak untuk satu tim.
 */
export function teamBreakdown(player: PlayerStat): string {
  if (player.byTeam.length < 2) return "";
  return player.byTeam
    .map(({ team, goals, assists }) =>
      [
        team.shortName,
        [
          goals > 0 ? count(goals, "gol") : "",
          assists > 0 ? count(assists, "assist") : "",
        ]
          .filter(Boolean)
          .join(", "),
      ].join(" "),
    )
    .join("; ");
}

/** Pemain dengan gol dan assist sama berbagi peringkat. */
function rankOf(stats: PlayerStat[], index: number) {
  let rank = index;
  while (
    rank > 0 &&
    stats[rank - 1].goals === stats[index].goals &&
    stats[rank - 1].assists === stats[index].assists
  )
    rank -= 1;
  return rank + 1;
}

/** Sorotan pemain terbaik: blok biru tua dengan nomor punggung besar. */
function BestPlayer({ players }: { players: PlayerStat[] }) {
  const [first] = players;
  return (
    <div className="hero-cut bg-navy px-5 pt-5 pb-10 text-white sm:px-8 sm:pt-7 sm:pb-14">
      <p className="font-display text-lg font-semibold text-ondark uppercase italic">
        {players.length > 1 ? "Pemain terbaik (sama kuat)" : "Pemain terbaik"}
      </p>
      <ul className="mt-2 space-y-4">
        {players.map((player) => (
          <li key={player.id} className="flex items-center gap-4 sm:gap-6">
            <span
              aria-hidden="true"
              className="w-16 shrink-0 text-center font-display text-6xl leading-none font-bold italic tabular-nums sm:w-24 sm:text-8xl"
            >
              {player.jerseyNumber ?? "–"}
            </span>
            <div className="min-w-0">
              <p className="font-display text-3xl leading-none font-bold break-words uppercase italic sm:text-5xl">
                {player.name}
              </p>
              <p className="mt-1 flex items-center gap-2 text-ondark">
                <TeamColor color={player.team.color} />
                {player.team.name}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 font-display text-2xl font-semibold tabular-nums">
        {count(first.goals, "gol")}, {count(first.assists, "assist")}
      </p>
      {players.map((player) =>
        teamBreakdown(player) ? (
          <p key={player.id} className="mt-1 text-ondark">
            {players.length > 1 ? `${player.name}: ` : ""}
            Per tim: {teamBreakdown(player)}
          </p>
        ) : null,
      )}
    </div>
  );
}

/** Pemain terbaik lalu tabel gol dan assist semua pemain yang tercatat. */
export function PlayerStats({ stats }: { stats: PlayerStat[] }) {
  if (stats.length === 0) {
    return (
      <div className="border-y border-line py-6">
        <p className="font-semibold">Belum ada gol yang tercatat.</p>
        <p className="mt-1 text-muted">
          Pemain terbaik dan statistik muncul setelah admin mencatat pencetak
          gol di laga yang selesai.
        </p>
      </div>
    );
  }

  return (
    <>
      <BestPlayer players={bestPlayers(stats)} />
      <table className="mt-8 w-full table-fixed border-collapse font-display text-lg tabular-nums sm:text-xl">
        <caption className="sr-only">
          Statistik pemain, diurutkan dari gol terbanyak lalu assist
        </caption>
        <colgroup>
          <col className="w-8 sm:w-12" />
          <col />
          <col className="w-14 sm:w-20" />
          <col className="w-16 sm:w-20" />
        </colgroup>
        <thead>
          <tr className="border-b-2 border-navy text-base text-muted">
            <th scope="col" className="py-2 text-center font-medium">
              <span aria-hidden="true">#</span>
              <span className="sr-only">Peringkat</span>
            </th>
            <th scope="col" className="py-2 pl-1 text-left font-medium">
              Pemain
            </th>
            <th scope="col" className="py-2 font-semibold text-navy">
              Gol
            </th>
            <th scope="col" className="py-2 font-medium">
              Assist
            </th>
          </tr>
        </thead>
        <tbody>
          {stats.map((player, index) => (
            <tr key={player.id} className="border-b border-line">
              <td className="py-3 text-center">{rankOf(stats, index)}</td>
              <th scope="row" className="py-2 pl-1 text-left font-semibold">
                <span className="block wrap-anywhere">{player.name}</span>
                <span className="flex items-center gap-1.5 font-sans text-sm font-normal text-muted">
                  <TeamColor color={player.team.color} />
                  <span className="min-w-0 wrap-anywhere">
                    {player.team.shortName}
                  </span>
                </span>
                {teamBreakdown(player) ? (
                  <span className="mt-0.5 block font-sans text-sm font-normal text-muted">
                    Per tim: {teamBreakdown(player)}
                  </span>
                ) : null}
              </th>
              <td className="text-center font-bold text-navy">
                {player.goals}
              </td>
              <td className="text-center">{player.assists}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
