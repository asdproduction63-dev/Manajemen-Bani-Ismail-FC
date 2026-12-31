import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TeamStats } from "@/components/team-stats";
import type { StandingRow } from "@/lib/types";

const standing: StandingRow = {
  position: 1,
  team: { id: 1, name: "Tim Putih", shortName: "Putih", color: null },
  played: 3,
  won: 2,
  drawn: 1,
  lost: 0,
  goalsFor: 11,
  goalsAgainst: 5,
  goalDifference: 6,
  points: 7,
};

const text = (row: StandingRow) =>
  renderToStaticMarkup(<TeamStats standing={row} ownGoals={2} />).replace(/<[^>]+>/g, " ");

describe("TeamStats", () => {
  it("menampilkan selisih gol bertanda dan rata-rata dengan koma desimal", () => {
    expect(text(standing)).toMatch(/Selisih gol\s+\+6/);
    expect(text(standing)).toMatch(/Rata-rata gol per laga\s+3,7/);
  });

  it("menampilkan jumlah gol bunuh diri", () => {
    expect(text(standing)).toMatch(/Gol bunuh diri\s+2/);
  });

  it("tidak menampilkan rata-rata sebelum tim bermain", () => {
    const fresh = { ...standing, played: 0, won: 0, drawn: 0, goalsFor: 0 };
    expect(text(fresh)).not.toContain("Rata-rata");
  });
});
