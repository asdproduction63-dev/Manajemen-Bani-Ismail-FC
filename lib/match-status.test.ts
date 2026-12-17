import { describe, expect, it } from "vitest";

import { matchOutcome, visibleScore } from "@/lib/match-status";
import type { Match, MatchStatus } from "@/lib/types";

const m = (status: MatchStatus, home: number | null, away: number | null) =>
  ({ status, homeScore: home, awayScore: away }) as Match;

describe("visibleScore", () => {
  it("laga live dan selesai menampilkan skor", () => {
    expect(visibleScore(m("live", 1, 0))).toEqual({ home: 1, away: 0 });
    expect(visibleScore(m("finished", 2, 2))).toEqual({ home: 2, away: 2 });
  });

  it("laga batal tidak pernah menampilkan skor, walau sempat terisi", () => {
    expect(visibleScore(m("cancelled", 3, 1))).toBeNull();
  });

  it("laga terjadwal atau skor kosong: tidak ada skor", () => {
    expect(visibleScore(m("scheduled", null, null))).toBeNull();
    expect(visibleScore(m("finished", null, 1))).toBeNull();
  });
});

describe("matchOutcome", () => {
  const withTeams = (status: MatchStatus, home: number | null, away: number | null) =>
    ({
      ...m(status, home, away),
      homeTeam: { id: 1, name: "Tim Putih", shortName: "Putih", color: null },
      awayTeam: { id: 2, name: "Tim Oren", shortName: "Oren", color: null },
    }) as Match;

  it("laga selesai: pemenang dan skor dengan angka besar dulu", () => {
    expect(matchOutcome(withTeams("finished", 3, 1))).toBe("Tim Putih menang 3-1");
    expect(matchOutcome(withTeams("finished", 0, 2))).toBe("Tim Oren menang 2-0");
    expect(matchOutcome(withTeams("finished", 2, 2))).toBe("Berakhir imbang 2-2");
  });

  it("laga live memakai kata unggul atau imbang", () => {
    expect(matchOutcome(withTeams("live", 0, 1))).toBe("Tim Oren unggul 1-0");
    expect(matchOutcome(withTeams("live", 0, 0))).toBe("Skor imbang 0-0");
  });

  it("laga terjadwal dan batal tidak punya kalimat hasil", () => {
    expect(matchOutcome(withTeams("scheduled", null, null))).toBeNull();
    expect(matchOutcome(withTeams("cancelled", 3, 1))).toBeNull();
  });
});
