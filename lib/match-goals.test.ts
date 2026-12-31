import { describe, expect, it } from "vitest";

import { parseGoals } from "@/lib/match-goals";

const match = { homeTeamId: 1, awayTeamId: 2, homeScore: 2, awayScore: 1 };

describe("parseGoals", () => {
  it("menerima gol dengan dan tanpa assist, dan boleh kurang dari skor", () => {
    expect(
      parseGoals(
        [
          { teamId: 1, scorerId: 10, assistId: 11 },
          { teamId: 2, scorerId: 20, isOwnGoal: true },
        ],
        match,
      ),
    ).toEqual({
      ok: true,
      goals: [
        { teamId: 1, scorerId: 10, assistId: 11, isOwnGoal: false },
        { teamId: 2, scorerId: 20, assistId: null, isOwnGoal: true },
      ],
    });
    expect(parseGoals([], match)).toEqual({ ok: true, goals: [] });
  });

  it("menolak gol lebih banyak dari skor tim", () => {
    const goals = [
      { teamId: 2, scorerId: 20, assistId: null },
      { teamId: 2, scorerId: 21, assistId: null },
    ];
    expect(parseGoals(goals, match)).toMatchObject({ ok: false });
  });

  it("menolak tim lain, pencetak kosong, dan assist oleh pencetak sendiri", () => {
    for (const item of [
      { teamId: 3, scorerId: 10 },
      { teamId: 1, scorerId: "10" },
      { teamId: 1, scorerId: 10, assistId: 10 },
      { teamId: 1, scorerId: 10, assistId: -1 },
      { teamId: 1, scorerId: 20, assistId: 11, isOwnGoal: true },
      { teamId: 1, scorerId: 20, isOwnGoal: "ya" },
    ])
      expect(parseGoals([item], match)).toMatchObject({ ok: false });
    expect(parseGoals("bukan daftar", match)).toMatchObject({ ok: false });
  });
});
