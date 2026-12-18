import Link from "next/link";
import { MatchFaceOff } from "@/components/match-face-off";
import { MatchCard } from "@/components/match-card";
import { formatDay } from "@/lib/format";
import type { Match } from "@/lib/types";

/** `highlightLatest` menampilkan hasil pertama sebagai sorotan besar. */
export function ResultList({
  matches,
  highlightLatest = false,
  emptyText = "Belum ada pertandingan selesai. Skor akhir muncul di sini setelah admin memasukkan hasil.",
}: {
  matches: Match[];
  highlightLatest?: boolean;
  emptyText?: string;
}) {
  if (matches.length === 0) {
    return <p className="border-y border-line py-6 text-muted">{emptyText}</p>;
  }

  const latest = highlightLatest ? matches[0] : null;
  const rest = latest ? matches.slice(1) : matches;

  return (
    <>
      {latest && (
        <Link
          href={`/pertandingan/${latest.id}`}
          className="group mb-8 block border-y-2 border-navy text-navy active:opacity-80"
        >
          <MatchFaceOff match={latest} tone="light" />
          <p className="border-t-2 border-navy/30 py-3 text-center underline-offset-4 group-hover:underline">
            {formatDay(latest.matchDate)}
            {latest.venue ? `, ${latest.venue}` : ""}
          </p>
        </Link>
      )}
      <ul className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((match) => (
          <li key={match.id} className="border-b border-line">
            <MatchCard match={match} shortNames />
          </li>
        ))}
      </ul>
    </>
  );
}
