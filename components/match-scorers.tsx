import type { Match, MatchGoal } from "@/lib/types";

/** Gol pemain yang mencetak lebih dari sekali digabung: "Andi (2)". */
function ScorerList({ goals, align }: { goals: MatchGoal[]; align: string }) {
  const byScorer = new Map<
    number,
    { name: string; goals: number; assists: string[]; isOwnGoal: boolean }
  >();
  for (const goal of goals) {
    const entry = byScorer.get(goal.scorer.id) ?? {
      name: goal.scorer.name,
      goals: 0,
      assists: [],
      isOwnGoal: goal.isOwnGoal,
    };
    entry.goals += 1;
    if (goal.assist) entry.assists.push(goal.assist.name);
    byScorer.set(goal.scorer.id, entry);
  }
  return (
    <ul className={`min-w-0 space-y-1 ${align}`}>
      {[...byScorer].map(([id, entry]) => (
        <li key={id} className="break-words">
          <span className="font-semibold text-white">
            {entry.name}
            {entry.goals > 1 ? ` (${entry.goals})` : ""}
          </span>
          {entry.isOwnGoal ? (
            <span className="block text-sm">gol bunuh diri</span>
          ) : null}
          {entry.assists.length > 0 ? (
            <span className="block text-sm">
              assist: {entry.assists.join(", ")}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Pencetak gol kedua tim di bawah papan skor, kandang di kiri. */
export function MatchScorers({
  match,
  goals,
}: {
  match: Match;
  goals: MatchGoal[];
}) {
  if (goals.length === 0) return null;
  const home = goals.filter(({ teamId }) => teamId === match.homeTeam.id);
  const away = goals.filter(({ teamId }) => teamId === match.awayTeam.id);
  return (
    <section aria-label="Pencetak gol" className="mt-4 text-ondark">
      <h2 className="sr-only">Pencetak gol</h2>
      <div className="grid grid-cols-2 gap-6 sm:gap-16">
        <div>
          <p className="sr-only">{match.homeTeam.name}</p>
          <ScorerList goals={home} align="text-right" />
        </div>
        <div>
          <p className="sr-only">{match.awayTeam.name}</p>
          <ScorerList goals={away} align="text-left" />
        </div>
      </div>
    </section>
  );
}
