import { TeamLabel } from "@/components/team-label";
import { formatSigned } from "@/lib/format";
import type { StandingPreviewRow } from "@/lib/standings-preview";

function movement(change: number) {
  if (change === 0) return null;
  return `${change > 0 ? "naik" : "turun"} ${Math.abs(change)}`;
}

/** Klasemen ringkas di panel admin, dengan tanda tim yang peringkat atau poinnya berubah. */
export function StandingsPreview({
  rows,
  title,
  note,
}: {
  rows: StandingPreviewRow[];
  title: string;
  note: string;
}) {
  return (
    <section aria-labelledby="judul-preview">
      <h3
        id="judul-preview"
        className="font-display text-2xl leading-none font-bold text-navy"
      >
        {title}
      </h3>
      <p aria-live="polite" className="mt-1 text-sm text-muted">
        {note}
      </p>
      <table className="mt-3 w-full table-fixed border-collapse font-display text-lg tabular-nums">
        <colgroup>
          <col className="w-8" />
          <col />
          <col className="w-12" />
          <col className="w-12" />
          <col className="w-20" />
        </colgroup>
        <thead>
          <tr className="border-b-2 border-navy text-base text-muted">
            <th scope="col" className="py-1 text-left font-medium">
              <span aria-hidden="true">#</span>
              <span className="sr-only">Posisi</span>
            </th>
            <th scope="col" className="py-1 text-left font-medium">
              Tim
            </th>
            <th scope="col" className="py-1 font-medium">
              Main
            </th>
            <th scope="col" className="py-1 font-medium">
              <abbr
                title="Selisih gol"
                aria-label="Selisih gol"
                className="no-underline"
              >
                SG
              </abbr>
            </th>
            <th scope="col" className="py-1 text-right font-semibold text-navy">
              Poin
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const moved = movement(row.positionChange);
            const isChanged = moved !== null || row.pointsChange !== 0;
            return (
              <tr
                key={row.team.id}
                className={`border-b border-line ${isChanged ? "bg-tint" : ""}`}
              >
                <td className="py-2 pl-1">{row.position}</td>
                <th scope="row" className="py-2 text-left font-semibold">
                  <TeamLabel team={row.team} />
                  {moved ? (
                    <span className="block font-sans text-sm font-semibold text-navy">
                      {moved}
                    </span>
                  ) : null}
                </th>
                <td className="py-2 text-center">{row.played}</td>
                <td className="py-2 text-center">
                  {formatSigned(row.goalDifference)}
                </td>
                <td className="py-2 pr-1 text-right text-xl font-bold">
                  {row.pointsChange !== 0 ? (
                    <span className="mr-2 text-base font-semibold text-navy">
                      <span className="sr-only">berubah </span>
                      {formatSigned(row.pointsChange)}
                      <span className="sr-only">, menjadi </span>
                    </span>
                  ) : null}
                  {row.points}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
