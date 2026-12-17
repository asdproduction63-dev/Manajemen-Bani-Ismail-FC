import { beforeAll, expect, it } from "vitest";

import { matches, seasons, teams } from "@/lib/db/schema";
import { addSeason, addTeams, createTestDb, type TestDb } from "@/lib/db/testing";

let db: TestDb;
let seasonId: number;
let team: Record<string, number>;

beforeAll(async () => {
  db = await createTestDb();
  seasonId = await addSeason(db);
  team = await addTeams(db, ["A", "B"]);
});

const insert = (patch: Partial<typeof matches.$inferInsert> = {}) =>
  db
    .insert(matches)
    .values({
      seasonId,
      homeTeamId: team.A,
      awayTeamId: team.B,
      matchDate: new Date("2026-12-20T05:45:00+07:00"),
      ...patch,
    })
    .returning();

/** Nama constraint yang menolak, supaya tes tidak lolos karena galat lain. */
const rejectedBy = async (action: Promise<unknown>) => {
  try {
    await action;
    return null;
  } catch (error) {
    const { cause } = error as { cause?: { constraint?: string } };
    return cause?.constraint ?? String(error);
  }
};

it("laga baru berstatus terjadwal tanpa skor", async () => {
  const [row] = await insert();
  expect(row).toMatchObject({ status: "scheduled", homeScore: null, awayScore: null });
});

it("menolak tim melawan dirinya sendiri", async () => {
  expect(await rejectedBy(insert({ awayTeamId: team.A }))).toBe("matches_distinct_teams");
});

it("menolak skor negatif dan laga selesai tanpa skor", async () => {
  expect(await rejectedBy(insert({ status: "live", homeScore: -1, awayScore: 0 }))).toBe(
    "matches_scores_non_negative",
  );
  expect(await rejectedBy(insert({ status: "finished", homeScore: 1 }))).toBe(
    "matches_finished_has_score",
  );
});

it("tim yang punya laga tidak bisa dihapus", async () => {
  await insert();
  expect(await rejectedBy(db.delete(teams))).toMatch(/_team_id_teams_id_fk$/);
});

it("nama tim tidak boleh ganda dan musim harus ada", async () => {
  expect(await rejectedBy(db.insert(teams).values({ name: "A", shortName: "A" }))).toBe(
    "teams_name_unique",
  );
  expect(await rejectedBy(insert({ seasonId: 999 }))).toBe("matches_season_id_seasons_id_fk");
  expect((await db.select().from(seasons)).length).toBe(1);
});
