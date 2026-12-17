import { expect, it } from "vitest";

import { groupForAdmin } from "@/lib/match-groups";
import type { Match, MatchStatus } from "@/lib/types";

const team = (id: number) => ({
  id,
  name: `T${id}`,
  shortName: `T${id}`,
  color: null,
});
const match = (id: number, hour: string, status: MatchStatus): Match => ({
  id,
  homeTeam: team(1),
  awayTeam: team(2),
  matchDate: `2026-12-20T${hour}:00+07:00`,
  venue: null,
  status,
  homeScore: null,
  awayScore: null,
});

it("memisahkan laga yang menunggu hasil dari yang akan datang", () => {
  const groups = groupForAdmin(
    [
      match(1, "09:00", "scheduled"),
      match(2, "07:00", "scheduled"),
      match(3, "06:00", "scheduled"),
      match(4, "08:00", "live"),
      match(5, "05:00", "finished"),
      match(6, "05:30", "finished"),
    ],
    new Date("2026-12-20T08:10:00+07:00"),
  );
  expect(
    groups.map(({ key, matches }) => [key, matches.map(({ id }) => id)]),
  ).toEqual([
    ["live", [4]],
    ["waiting", [3, 2]],
    ["upcoming", [1]],
    ["finished", [6, 5]],
  ]);
});
