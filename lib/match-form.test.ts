import { expect, it } from "vitest";

import { parseMatchForm, type MatchFormValues } from "@/lib/match-form";
import type { Match, MatchStatus } from "@/lib/types";

const teams = ["Putih", "Oren", "Hijau", "Biru"].map((name, index) => ({
  id: index + 1,
  name,
  shortName: name,
  color: null,
}));
const other = (status: MatchStatus = "scheduled"): Match => ({
  id: 9,
  homeTeam: teams[0],
  awayTeam: teams[2],
  matchDate: "2026-12-19T22:45:00.000Z",
  venue: null,
  status,
  homeScore: null,
  awayScore: null,
});
const valid: MatchFormValues = {
  homeTeamId: "1",
  awayTeamId: "2",
  matchDate: "2026-12-20T05:45",
  venue: " Namuja ",
  status: "scheduled",
  notes: "",
};
const errorsFor = (patch: Partial<MatchFormValues>, others: Match[] = []) => {
  const result = parseMatchForm({ ...valid, ...patch }, teams, others);
  return result.ok ? {} : result.errors;
};

it("menerima jadwal yang valid", () => {
  expect(parseMatchForm(valid, teams, [])).toEqual({
    ok: true,
    data: {
      homeTeamId: 1,
      awayTeamId: 2,
      matchDate: "2026-12-20T05:45:00+07:00",
      venue: "Namuja",
      status: "scheduled",
      notes: null,
    },
  });
});

it("menolak tim sama, tim tidak dikenal, dan waktu kosong", () => {
  expect(errorsFor({ awayTeamId: "1" })).toHaveProperty("awayTeamId");
  expect(errorsFor({ homeTeamId: "99" })).toHaveProperty("homeTeamId");
  expect(errorsFor({ matchDate: "" })).toHaveProperty("matchDate");
  expect(errorsFor({ matchDate: "0226-12-20T05:45" }).matchDate).toContain(
    "tahun",
  );
  expect(errorsFor({ status: "finished" })).toHaveProperty("status");
});

it("menolak satu tim main dua kali di jam yang sama", () => {
  expect(errorsFor({}, [other()]).matchDate).toContain("Putih lawan Hijau");
  expect(errorsFor({}, [other("cancelled")])).toEqual({});
  expect(errorsFor({ homeTeamId: "4" }, [other()])).toEqual({});
  expect(errorsFor({ status: "cancelled" }, [other()])).toEqual({});
});
