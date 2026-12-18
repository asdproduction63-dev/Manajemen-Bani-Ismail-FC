import Link from "next/link";
import { TeamColor } from "@/components/team-label";
import { formatSigned } from "@/lib/format";
import type { StandingRow } from "@/lib/types";

// `width` berlaku di HP: kolom gol lebih lebar supaya angka tiga digit tetap muat.
// Di bawah 360px kolom GM dan GK disembunyikan; selisih gol tetap tampil.
const COLUMNS = [
  { key: "played", short: "M", label: "Main", width: "w-[6.6%]" },
  { key: "won", short: "Mn", label: "Menang", width: "w-[6.6%]" },
  { key: "drawn", short: "S", label: "Seri", width: "w-[6.6%]" },
  { key: "lost", short: "K", label: "Kalah", width: "w-[6.6%]" },
  {
    key: "goalsFor",
    short: "GM",
    label: "Gol memasukkan",
    width: "w-[8.6%]",
    hide: "max-[360px]:hidden",
  },
  {
    key: "goalsAgainst",
    short: "GK",
    label: "Gol kemasukan",
    width: "w-[8.6%]",
    hide: "max-[360px]:hidden",
  },
  {
    key: "goalDifference",
    short: "SG",
    label: "Selisih gol",
    width: "w-[10.4%]",
  },
] as const;

/** Kelas sembunyi di layar sangat sempit; kosong untuk kolom yang selalu tampil. */
const hideOn = (column: (typeof COLUMNS)[number]) =>
  "hide" in column ? column.hide : "";

const COMPACT_KEYS: readonly string[] = ["played", "goalDifference"];

/** `compact` hanya menampilkan main, selisih gol, dan poin, mis. untuk beranda. */
export function StandingsTable({
  rows,
  compact = false,
}: {
  rows: StandingRow[];
  compact?: boolean;
}) {
  const columns = compact
    ? COLUMNS.filter((column) => COMPACT_KEYS.includes(column.key))
    : COLUMNS;

  if (rows.length === 0) {
    return (
      <p className="border-y border-line py-6 text-muted">
        Belum ada tim di musim ini. Klasemen muncul setelah admin menambahkan
        tim.
      </p>
    );
  }

  const hasResults = rows.some((row) => row.played > 0);

  return (
    <>
      <table className="w-full table-fixed border-collapse font-display text-lg tabular-nums sm:text-xl">
        <caption className="sr-only">
          Klasemen, diurutkan dari poin tertinggi
        </caption>
        <colgroup>
          <col className="w-6 sm:w-12" />
          <col />
          {columns.map((column) => (
            <col
              key={column.key}
              className={
                compact
                  ? "w-[14%]"
                  : `${column.width} sm:w-[7.5%] ${hideOn(column)}`
              }
            />
          ))}
          <col className={compact ? "w-[16%]" : "w-[10.5%] sm:w-[10%]"} />
        </colgroup>
        <thead>
          <tr className="border-b-2 border-navy text-base text-muted">
            <th scope="col" className="py-2 text-center font-medium">
              <span aria-hidden="true">#</span>
              <span className="sr-only">Posisi</span>
            </th>
            <th scope="col" className="py-2 pl-1 text-left font-medium">
              Tim
            </th>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`py-2 font-medium ${hideOn(column)}`}
              >
                <abbr
                  title={column.label}
                  aria-label={column.label}
                  className="no-underline"
                >
                  {column.short}
                </abbr>
              </th>
            ))}
            <th scope="col" className="py-2 font-semibold text-navy">
              Poin
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isLeader = hasResults && row.position === 1;
            return (
              <tr
                key={row.team.id}
                className={
                  isLeader ? "bg-navy text-white" : "border-b border-line"
                }
              >
                <td className="py-3 text-center">{row.position}</td>
                <th scope="row" className="pl-1 text-left font-semibold">
                  <Link
                    href={`/tim/${row.team.id}`}
                    className="flex min-h-13 min-w-0 items-center gap-1.5 underline-offset-4 hover:underline active:opacity-70 sm:gap-2"
                  >
                    <TeamColor color={row.team.color} />
                    {compact ? (
                      <span className="min-w-0 wrap-anywhere">
                        {row.team.name}
                      </span>
                    ) : (
                      <>
                        <span className="min-w-0 wrap-anywhere sm:hidden">
                          {row.team.shortName}
                        </span>
                        <span className="hidden min-w-0 wrap-anywhere sm:inline">
                          {row.team.name}
                        </span>
                      </>
                    )}
                  </Link>
                </th>
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`py-3 text-center ${compact ? "" : `text-base sm:text-xl ${hideOn(column)}`}`}
                  >
                    {column.key === "goalDifference"
                      ? formatSigned(row.goalDifference)
                      : row[column.key]}
                  </td>
                ))}
                <td className="py-3 text-center text-xl font-bold sm:text-2xl">
                  {row.points}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {hasResults ? null : (
        <p className="mt-3 text-sm font-semibold">
          Belum ada laga selesai, jadi urutan masih menurut abjad.
        </p>
      )}
      <p className="mt-3 text-sm text-muted">
        {compact
          ? "M main, SG selisih gol."
          : "M main, Mn menang, S seri, K kalah, GM gol memasukkan, GK gol kemasukan, SG selisih gol. Menang 3 poin, seri 1 poin."}
      </p>
    </>
  );
}
