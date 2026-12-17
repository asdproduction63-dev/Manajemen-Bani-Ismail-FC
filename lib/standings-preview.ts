import { calculateStandings } from "@/lib/standings";
import type { Match, StandingRow, Team } from "@/lib/types";

export type StandingPreviewRow = StandingRow & {
  /** Positif berarti naik peringkat. */
  positionChange: number;
  pointsChange: number;
};

/** Klasemen bila `changed` menggantikan laga ber-id sama, dibanding klasemen sekarang. */
export function previewStandings(
  teams: Team[],
  matches: Match[],
  changed: Match | null,
): StandingPreviewRow[] {
  const before = new Map(
    calculateStandings(teams, matches).map((row) => [row.team.id, row]),
  );
  const next = changed
    ? matches.map((match) => (match.id === changed.id ? changed : match))
    : matches;
  return calculateStandings(teams, next).map((row) => {
    const previous = before.get(row.team.id)!;
    return {
      ...row,
      positionChange: previous.position - row.position,
      pointsChange: row.points - previous.points,
    };
  });
}
