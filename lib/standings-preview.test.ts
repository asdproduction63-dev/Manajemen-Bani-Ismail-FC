import { expect, it } from "vitest";

import { previewStandings } from "@/lib/standings-preview";
import type { Match } from "@/lib/types";

const teams = ["A", "B", "C"].map((name, index) => ({
  id: index + 1,
  name,
  shortName: name,
  color: null,
}));
const match: Match = {
  id: 1,
  homeTeam: teams[0],
  awayTeam: teams[2],
  matchDate: "2026-12-20T05:45:00+07:00",
  venue: null,
  status: "scheduled",
  homeScore: null,
  awayScore: null,
};
const changes = (rows: ReturnType<typeof previewStandings>) =>
  rows.map((row) => [row.team.name, row.positionChange, row.pointsChange]);

it("menunjukkan pergeseran peringkat dan poin", () => {
  const finished: Match = {
    ...match,
    status: "finished",
    homeScore: 0,
    awayScore: 2,
  };
  expect(changes(previewStandings(teams, [match], finished))).toEqual([
    ["C", 2, 3],
    ["B", 0, 0],
    ["A", -2, 0],
  ]);
});

it("mengurangi poin saat hasil lama dikoreksi", () => {
  const saved: Match = {
    ...match,
    status: "finished",
    homeScore: 0,
    awayScore: 2,
  };
  const draw: Match = { ...saved, homeScore: 2 };
  expect(changes(previewStandings(teams, [saved], draw))).toEqual([
    ["A", 2, 1],
    ["C", -1, -2],
    ["B", -1, 0],
  ]);
});

it("laga berlangsung tidak mengubah klasemen", () => {
  const live: Match = { ...match, status: "live", homeScore: 5, awayScore: 0 };
  expect(
    previewStandings(teams, [match], live).every(
      (row) => row.positionChange === 0 && row.pointsChange === 0,
    ),
  ).toBe(true);
});
