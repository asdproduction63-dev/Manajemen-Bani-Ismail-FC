import { beforeEach, describe, expect, it } from "vitest";

import { saveResultWithGoals } from "@/lib/db/mutations/match-goals";
import { insertPlayer, updatePlayer } from "@/lib/db/mutations/players";
import {
  countTeamOwnGoals,
  queryMatchGoals,
  queryPlayerStats,
  querySquads,
} from "@/lib/db/queries/players";
import {
  addMatch,
  addPlayer,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";

let db: TestDb;
let seasonId: number;
let t: Record<string, number>;
let p: Record<string, number>;

beforeEach(async () => {
  db = await createTestDb();
  seasonId = await addSeason(db);
  t = await addTeams(db, ["Merah", "Putih"]);
  p = {
    andi: await addPlayer(db, t.Merah, "Andi", { jerseyNumber: 9 }),
    budi: await addPlayer(db, t.Merah, "Budi", { jerseyNumber: 7 }),
    caca: await addPlayer(db, t.Putih, "Caca"),
  };
});

const finish = (matchId: number, homeScore: number, awayScore: number) => ({
  matchId,
  status: "finished" as const,
  homeScore,
  awayScore,
});

describe("saveResultWithGoals dan statistik pemain", () => {
  it("menyimpan gol, mengganti gol lama, dan menghitung statistik", async () => {
    const matchId = await addMatch(db, seasonId, t.Merah, t.Putih, null);
    await saveResultWithGoals(db, finish(matchId, 2, 1), [
      { teamId: t.Merah, scorerId: p.budi, assistId: null },
      { teamId: t.Merah, scorerId: p.budi, assistId: p.andi },
      { teamId: t.Putih, scorerId: p.caca, assistId: null },
    ]);
    // Koreksi: gol kedua ternyata dicetak Andi dengan assist Budi.
    const outcome = await saveResultWithGoals(db, finish(matchId, 2, 1), [
      { teamId: t.Merah, scorerId: p.budi, assistId: null },
      { teamId: t.Merah, scorerId: p.andi, assistId: p.budi },
      { teamId: t.Putih, scorerId: p.caca, assistId: null },
    ]);
    expect(outcome).toMatchObject({ ok: true });

    const goals = await queryMatchGoals(db, { matchId });
    expect(
      goals.map((goal) => [goal.scorer.name, goal.assist?.name ?? null]),
    ).toEqual([
      ["Budi", null],
      ["Andi", "Budi"],
      ["Caca", null],
    ]);

    const stats = await queryPlayerStats(db, seasonId);
    expect(stats.map((row) => [row.name, row.goals, row.assists])).toEqual([
      ["Budi", 1, 1],
      ["Andi", 1, 0],
      ["Caca", 1, 0],
    ]);
    expect(stats[0]).toMatchObject({
      jerseyNumber: 7,
      team: { name: "Merah" },
    });
  });

  it("tanpa daftar gol, gol yang tercatat dibiarkan", async () => {
    const matchId = await addMatch(db, seasonId, t.Merah, t.Putih, null);
    await saveResultWithGoals(db, finish(matchId, 1, 0), [
      { teamId: t.Merah, scorerId: p.andi, assistId: null },
    ]);
    await saveResultWithGoals(db, finish(matchId, 2, 0), null);
    expect(await queryMatchGoals(db, { matchId })).toHaveLength(1);
  });

  it("menolak pemain tim lain dan membatalkan skornya juga", async () => {
    const matchId = await addMatch(db, seasonId, t.Merah, t.Putih, null);
    const outcome = await saveResultWithGoals(db, finish(matchId, 1, 0), [
      { teamId: t.Merah, scorerId: p.caca, assistId: null },
    ]);
    expect(outcome).toEqual({ ok: false, reason: "invalid_goals" });
    const goals = await queryMatchGoals(db, { seasonId });
    expect(goals).toEqual([]);
    const { rows } = await db.execute(
      `select status from matches where id = ${matchId}`,
    );
    expect(rows[0]).toEqual({ status: "scheduled" });
  });

  it("gol bunuh diri dihitung untuk tim pelakunya, bukan ke top skor", async () => {
    const matchId = await addMatch(db, seasonId, t.Merah, t.Putih, null);
    const ownGoal = {
      teamId: t.Merah,
      scorerId: p.caca,
      assistId: null,
      isOwnGoal: true,
    };
    // Disimpan dua kali: gol yang sudah tercatat juga harus tetap sah.
    for (let i = 0; i < 2; i += 1)
      expect(
        await saveResultWithGoals(db, finish(matchId, 1, 0), [ownGoal]),
      ).toMatchObject({ ok: true });

    expect(await queryMatchGoals(db, { matchId })).toMatchObject([
      { teamId: t.Merah, scorer: { name: "Caca" }, isOwnGoal: true },
    ]);
    expect(await queryPlayerStats(db, seasonId)).toEqual([]);
    expect(await countTeamOwnGoals(db, seasonId, t.Putih)).toBe(1);
    expect(await countTeamOwnGoals(db, seasonId, t.Merah)).toBe(0);

    // Pemain tim yang mendapat gol bukan pelaku gol bunuh diri, dan tanda
    // bunuh diri tidak membuat pemain lawan sah untuk gol biasa.
    for (const goal of [
      { ...ownGoal, scorerId: p.andi },
      { ...ownGoal, isOwnGoal: false },
    ])
      expect(
        await saveResultWithGoals(db, finish(matchId, 1, 0), [goal]),
      ).toEqual({ ok: false, reason: "invalid_goals" });
  });

  it("laga yang masih berlangsung belum dihitung ke statistik", async () => {
    const matchId = await addMatch(db, seasonId, t.Merah, t.Putih, null);
    await saveResultWithGoals(
      db,
      { ...finish(matchId, 1, 0), status: "live" },
      [{ teamId: t.Merah, scorerId: p.andi, assistId: null }],
    );
    expect(await queryPlayerStats(db, seasonId)).toEqual([]);
  });
});

describe("pemain", () => {
  it("menambah, mengubah, dan mengurutkan pemain aktif lebih dulu", async () => {
    const added = await insertPlayer(db, t.Putih, {
      name: "Dodi",
      jerseyNumber: 1,
      isActive: true,
    });
    expect(added).toMatchObject({
      ok: true,
      player: { name: "Dodi", teamId: t.Putih },
    });
    await updatePlayer(db, p.andi, {
      name: "Andi",
      jerseyNumber: 9,
      isActive: false,
    });

    const squads = await querySquads(db);
    expect(squads.map((row) => [row.name, row.isActive])).toEqual([
      ["Dodi", true],
      ["Budi", true],
      ["Caca", true],
      ["Andi", false],
    ]);
    expect(
      await insertPlayer(db, 9999, {
        name: "X",
        jerseyNumber: null,
        isActive: true,
      }),
    ).toEqual({ ok: false, reason: "not_found" });
    expect(
      await updatePlayer(db, 9999, {
        name: "X",
        jerseyNumber: null,
        isActive: true,
      }),
    ).toEqual({ ok: false, reason: "not_found" });
  });
});
