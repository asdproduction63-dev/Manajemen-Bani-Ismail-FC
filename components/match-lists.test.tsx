import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { FixtureList } from "@/components/fixture-list";
import { ResultList } from "@/components/result-list";
import type { Match } from "@/lib/types";

const putih = {
  id: 1,
  name: "Tim Putih",
  shortName: "Putih",
  color: "#ffffff",
};
const oren = { id: 2, name: "Tim Oren", shortName: "Oren", color: "#ef6c00" };

function match(id: number, venue: string, extra: Partial<Match> = {}): Match {
  return {
    id,
    homeTeam: putih,
    awayTeam: oren,
    matchDate: `2026-12-19T2${id}:00:00.000Z`,
    venue,
    status: "scheduled",
    homeScore: null,
    awayScore: null,
    ...extra,
  };
}

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

it("jadwal ringkas memakai kartu laga dan menulis lokasi sekali per hari", () => {
  const html = renderToStaticMarkup(
    <FixtureList matches={[match(1, "Namuja"), match(2, "Namuja")]} />,
  );
  expect(html.match(/href="\/pertandingan\/\d"/g)).toHaveLength(2);
  expect(text(html).match(/Namuja/g)).toHaveLength(1);
  expect(text(html)).toContain("pukul");
  expect(html).not.toContain("Tim Putih");
});

it("lokasi berbeda dalam satu hari ditulis di setiap kartu", () => {
  const html = renderToStaticMarkup(
    <FixtureList matches={[match(1, "Namuja"), match(2, "Lapangan B")]} />,
  );
  expect(text(html)).toMatch(/Namuja.*Lapangan B/);
});

it("hasil memakai kartu laga dengan skor akhir", () => {
  const done = (id: number) =>
    match(id, "Namuja", { status: "finished", homeScore: 2, awayScore: 1 });
  const out = text(
    renderToStaticMarkup(
      <ResultList highlightLatest matches={[done(1), done(2)]} />,
    ),
  );
  expect(out).toContain("skor 2 – lawan 1 Selesai");
});
