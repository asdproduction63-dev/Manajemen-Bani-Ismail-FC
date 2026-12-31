import { formatSigned } from "@/lib/format";
import type { StandingRow } from "@/lib/types";

const averageFormat = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 1,
});

/** Statistik ringkas satu tim di musim berjalan, dari baris klasemennya. */
export function TeamStats({
  standing,
  ownGoals,
}: {
  standing: StandingRow;
  ownGoals: number;
}) {
  const stats = [
    { label: "Main", value: standing.played },
    { label: "Menang", value: standing.won },
    { label: "Seri", value: standing.drawn },
    { label: "Kalah", value: standing.lost },
    { label: "Gol memasukkan", value: standing.goalsFor },
    { label: "Gol kemasukan", value: standing.goalsAgainst },
    { label: "Gol bunuh diri", value: ownGoals },
    { label: "Selisih gol", value: formatSigned(standing.goalDifference) },
    // Tanpa laga, rata-rata tidak punya arti.
    ...(standing.played > 0
      ? [
          {
            label: "Rata-rata gol per laga",
            value: averageFormat.format(standing.goalsFor / standing.played),
          },
        ]
      : []),
  ];

  return (
    <dl className="border-t-2 border-navy">
      {stats.map(({ label, value }) => (
        <div
          key={label}
          className="flex items-baseline justify-between gap-4 border-b border-line py-2"
        >
          <dt className="text-muted">{label}</dt>
          <dd className="font-display text-2xl font-semibold tabular-nums">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
