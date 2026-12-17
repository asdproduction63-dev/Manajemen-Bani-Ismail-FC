import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MatchDays } from "@/components/match-days";
import type { Match } from "@/lib/types";

const team = (id: number, name: string) => ({ id, name: `Tim ${name}`, shortName: name, color: null });
const match = (id: number, matchDate: string, venue = "Namuja Mini Soccer"): Match => ({
  id,
  matchDate,
  venue,
  status: "finished",
  homeTeam: team(1, "Putih"),
  awayTeam: team(2, "Oren"),
  homeScore: 1,
  awayScore: 0,
});

const ids = (markup: string) => [...markup.matchAll(/href="\/pertandingan\/(\d+)"/g)].map((m) => Number(m[1]));
const days = (markup: string) => [...markup.matchAll(/<h2[^>]*><span[^>]*>([^<]+)</g)].map((m) => m[1]);

describe("MatchDays", () => {
  it("urutan tanggal mengikuti masukan, laga dalam satu tanggal urut jam", () => {
    // Masukan gaya halaman hasil: terbaru dulu.
    const markup = renderToStaticMarkup(
      <MatchDays
        matches={[
          match(4, "2026-12-27T01:00:00.000Z"),
          match(3, "2026-12-26T22:45:00.000Z"),
          match(2, "2026-12-20T00:00:00.000Z"),
          match(1, "2026-12-19T22:45:00.000Z"),
        ]}
      />,
    );
    expect(days(markup)).toEqual(["Minggu, 27 Desember 2026", "Minggu, 20 Desember 2026"]);
    expect(ids(markup)).toEqual([3, 4, 1, 2]);
  });

  it("lokasi di judul bila sama, di tiap kartu bila berbeda", () => {
    const same = renderToStaticMarkup(
      <MatchDays matches={[match(1, "2026-12-19T22:45:00.000Z"), match(2, "2026-12-19T23:03:00.000Z")]} />,
    );
    expect(same.match(/Namuja Mini Soccer/g)).toHaveLength(1);

    const mixed = renderToStaticMarkup(
      <MatchDays
        matches={[match(1, "2026-12-19T22:45:00.000Z"), match(2, "2026-12-19T23:03:00.000Z", "AM Futsal")]}
      />,
    );
    expect(mixed).toContain("AM Futsal");
    expect(mixed.match(/Namuja Mini Soccer/g)).toHaveLength(1);
  });
});
