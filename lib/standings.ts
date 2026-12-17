import type { Match, StandingRow, Team } from "@/lib/types";

/** Urutan kode huruf, sama seperti collation "C" di Postgres. */
const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Urutan: poin, selisih gol, gol memasukkan, lalu nama tim tanpa membedakan
 * huruf besar. Harus sama dengan `queryStandings`.
 */
export function calculateStandings(
  teams: Team[],
  matches: Match[],
): StandingRow[] {
  const rows = new Map(
    teams.map((team) => [
      team.id,
      { team, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0 },
    ]),
  );

  function record(teamId: number, scored: number, conceded: number) {
    const row = rows.get(teamId);
    if (!row) return;
    row.goalsFor += scored;
    row.goalsAgainst += conceded;
    if (scored > conceded) row.won += 1;
    else if (scored === conceded) row.drawn += 1;
    else row.lost += 1;
  }

  for (const match of matches) {
    if (match.status !== "finished") continue;
    if (match.homeScore === null || match.awayScore === null) continue;
    record(match.homeTeam.id, match.homeScore, match.awayScore);
    record(match.awayTeam.id, match.awayScore, match.homeScore);
  }

  return [...rows.values()]
    .map((row) => ({
      ...row,
      played: row.won + row.drawn + row.lost,
      goalDifference: row.goalsFor - row.goalsAgainst,
      points: row.won * 3 + row.drawn,
    }))
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.goalDifference - a.goalDifference ||
        b.goalsFor - a.goalsFor ||
        compareText(a.team.name.toLowerCase(), b.team.name.toLowerCase()) ||
        a.team.id - b.team.id,
    )
    .map((row, index) => ({ ...row, position: index + 1 }));
}
