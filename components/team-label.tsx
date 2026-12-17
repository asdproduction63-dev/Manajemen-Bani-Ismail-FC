import type { Team } from "@/lib/types";

export function TeamColor({ color }: { color: string | null }) {
  if (!color) return null;
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-2.5 shrink-0 rounded-[2px] border border-muted"
      style={{ backgroundColor: color }}
    />
  );
}

export function TeamLabel({ team }: { team: Team }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <TeamColor color={team.color} />
      <span className="min-w-0 break-words">{team.name}</span>
    </span>
  );
}
