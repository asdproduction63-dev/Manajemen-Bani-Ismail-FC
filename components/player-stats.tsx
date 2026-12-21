import { TeamColor } from "@/components/team-label";
import { bestKeepers, bestPlayers } from "@/lib/best-players";
import type { KeeperStat, PlayerStat } from "@/lib/types";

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

/**
 * Sorotan GK terbaik, tepat di bawah pemain terbaik. Warnanya terang supaya
 * pemain terbaik tetap jadi sorotan utama.
 */
export function BestKeeper({ keepers }: { keepers: KeeperStat[] }) {
  const best = bestKeepers(keepers);
  if (best.length === 0) return null;
  const [first] = best;
  return (
    <section
      aria-labelledby="judul-gk-terbaik"
      className="bg-tint px-5 py-5 sm:px-8 sm:py-6"
    >
      <h3
        id="judul-gk-terbaik"
        className="font-display text-lg font-semibold text-muted uppercase italic"
      >
        {best.length > 1 ? "GK terbaik (sama kuat)" : "GK terbaik"}
      </h3>
      <ul className="mt-2 space-y-3">
        {best.map((keeper) => (
          <li key={keeper.id} className="flex items-center gap-4 sm:gap-6">
            <span
              aria-hidden="true"
              className="w-16 shrink-0 text-center font-display text-5xl leading-none font-bold text-navy italic tabular-nums sm:w-24 sm:text-6xl"
            >
              {keeper.cleanSheets}
            </span>
            <div className="min-w-0">
              <p className="font-display text-2xl leading-none font-bold break-words text-navy uppercase italic sm:text-4xl">
                {keeper.name}
              </p>
              {keeper.team ? (
                <p className="mt-1 flex items-center gap-2 text-muted">
                  <TeamColor color={keeper.team.color} />
                  {keeper.team.name}
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 font-display text-xl font-semibold text-navy tabular-nums">
        {count(first.cleanSheets, "clean sheet")} dari{" "}
        {count(first.games, "laga")}
      </p>
    </section>
  );
}

type RankRow = {
  id: number;
  name: string;
  team: PlayerStat["team"] | null;
  note?: string;
  values: number[];
};

/** Peringkat berbagi bila semua angka sama dengan baris di atasnya. */
function rankRows(rows: RankRow[], index: number) {
  let rank = index;
  while (
    rank > 0 &&
    rows[rank - 1].values.every((value, i) => value === rows[index].values[i])
  )
    rank -= 1;
  return rank + 1;
}

/** Tabel peringkat pemain; kolom angka pertama yang menentukan urutan. */
export function RankTable({
  caption,
  nameHeader = "Pemain",
  headers,
  rows,
}: {
  caption: string;
  nameHeader?: string;
  headers: string[];
  rows: RankRow[];
}) {
  return (
    <table className="w-full table-fixed border-collapse font-display text-lg tabular-nums sm:text-xl">
      <caption className="sr-only">{caption}</caption>
      <colgroup>
        <col className="w-8 sm:w-12" />
        <col />
        {headers.map((header) => (
          <col key={header} className="w-16 sm:w-24" />
        ))}
      </colgroup>
      <thead>
        <tr className="border-b-2 border-navy text-base text-muted">
          <th scope="col" className="py-2 text-center font-medium">
            <span aria-hidden="true">#</span>
            <span className="sr-only">Peringkat</span>
          </th>
          <th scope="col" className="py-2 pl-1 text-left font-medium">
            {nameHeader}
          </th>
          {headers.map((header, index) => (
            <th
              key={header}
              scope="col"
              className={`py-2 ${index === 0 ? "font-semibold text-navy" : "font-medium"}`}
            >
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={row.id} className="border-b border-line">
            <td className="py-3 text-center">{rankRows(rows, index)}</td>
            <th scope="row" className="py-2 pl-1 text-left font-semibold">
              <span className="block wrap-anywhere">{row.name}</span>
              {row.team ? (
                <span className="flex items-center gap-1.5 font-sans text-sm font-normal text-muted">
                  <TeamColor color={row.team.color} />
                  <span className="min-w-0 wrap-anywhere">
                    {row.team.shortName}
                  </span>
                </span>
              ) : null}
              {row.note ? (
                <span className="mt-0.5 block font-sans text-sm font-normal text-muted">
                  {row.note}
                </span>
              ) : null}
            </th>
            {row.values.map((value, i) => (
              <td
                key={headers[i]}
                className={`text-center ${i === 0 ? "font-bold text-navy" : ""}`}
              >
                {value}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const scorerRows = (stats: PlayerStat[]): RankRow[] =>
  stats.map((player) => ({
    id: player.id,
    name: player.name,
    team: player.team,
    note: teamBreakdown(player) ? `Per tim: ${teamBreakdown(player)}` : "",
    values: [player.goals, player.assists],
  }));

export const keeperRows = (keepers: KeeperStat[]): RankRow[] =>
  keepers.map((keeper) => ({
    id: keeper.id,
    name: keeper.name,
    team: keeper.team,
    values: [keeper.cleanSheets, keeper.games],
  }));

/** Pemain terbaik, GK terbaik, lalu tabel gol dan assist semua pemain yang tercatat. */
export function PlayerStats({
  stats,
  keepers = [],
}: {
  stats: PlayerStat[];
  keepers?: KeeperStat[];
}) {
  if (stats.length === 0) {
    return (
      <>
        <div className="border-y border-line py-6">
          <p className="font-semibold">Belum ada gol yang tercatat.</p>
          <p className="mt-1 text-muted">
            Pemain terbaik dan statistik muncul setelah admin mencatat pencetak
            gol di laga yang selesai.
          </p>
        </div>
        <div className="mt-6">
          <BestKeeper keepers={keepers} />
        </div>
      </>
    );
  }

  return (
    <>
      <BestPlayer players={bestPlayers(stats)} />
      <BestKeeper keepers={keepers} />
      <div className="mt-8">
        <RankTable
          caption="Statistik pemain, diurutkan dari gol terbanyak lalu assist"
          headers={["Gol", "Assist"]}
          rows={scorerRows(stats)}
        />
      </div>
    </>
  );
}
