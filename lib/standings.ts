import type { Match, StandingRow, Team } from "@/lib/types";

/** Urutan: poin, selisih gol, gol memasukkan, lalu nama tim. */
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
        a.team.name.localeCompare(b.team.name, "id"),
    )
    .map((row, index) => ({ ...row, position: index + 1 }));
}
