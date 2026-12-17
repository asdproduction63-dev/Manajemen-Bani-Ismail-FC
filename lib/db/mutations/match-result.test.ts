import { beforeEach, describe, expect, it } from "vitest";

import { updateMatchResult } from "@/lib/db/mutations/match-result";
import { validateMatchResult } from "@/lib/match-result";
import { queryMatchById } from "@/lib/db/queries/matches";
import {
  addMatch,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";

describe("validateMatchResult", () => {
  const valid = { matchId: "3", status: "finished", homeScore: "4", awayScore: "0" };

  it("menerima input form (teks) dan mengubahnya jadi angka", () => {
    expect(validateMatchResult(valid)).toEqual({
      ok: true,
      value: { matchId: 3, status: "finished", homeScore: 4, awayScore: 0 },
    });
  });

  it.each([
    [{ homeScore: "-1" }, "homeScore", "tidak boleh negatif"],
    [{ awayScore: "" }, "awayScore", "wajib diisi"],
    [{ awayScore: "2.5" }, "awayScore", "wajib diisi"],
    [{ homeScore: "100" }, "homeScore", "maksimal 99"],
    [{ status: "cancelled" }, "status", "Status"],
    [{ matchId: "0" }, "matchId", "tidak valid"],
  ])("menolak %j", (override, field, message) => {
    const result = validateMatchResult({ ...valid, ...override });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[field as keyof typeof result.errors]).toContain(message);
  });
});

describe("updateMatchResult", () => {
  let db: TestDb;
  let seasonId: number;
  let t: Record<string, number>;

  beforeEach(async () => {
    db = await createTestDb();
    seasonId = await addSeason(db);
    t = await addTeams(db, ["Merah", "Putih"]);
  });

  it("menyimpan hasil akhir dan boleh mengoreksinya", async () => {
    const id = await addMatch(db, seasonId, t.Merah, t.Putih, null);
    expect(
      await updateMatchResult(db, { matchId: id, status: "finished", homeScore: 2, awayScore: 1 }),
    ).toEqual({ ok: true, seasonId });
    await updateMatchResult(db, { matchId: id, status: "finished", homeScore: 3, awayScore: 1 });
    expect(await queryMatchById(db, id)).toMatchObject({ status: "finished", homeScore: 3, awayScore: 1 });
  });

  it("menolak laga yang dibatalkan atau tidak ada", async () => {
    const id = await addMatch(db, seasonId, t.Merah, t.Putih, null, "cancelled");
    const input = { matchId: id, status: "finished" as const, homeScore: 1, awayScore: 0 };
    expect(await updateMatchResult(db, input)).toEqual({ ok: false, reason: "cancelled" });
    expect(await updateMatchResult(db, { ...input, matchId: 9999 })).toEqual({
      ok: false,
      reason: "not_found",
    });
    expect(await queryMatchById(db, id)).toMatchObject({ status: "cancelled", homeScore: null });
  });

  it("tidak meneruskan skor laga yang dibatalkan setelah sempat terisi", async () => {
    const id = await addMatch(db, seasonId, t.Merah, t.Putih, [2, 1], "cancelled");
    expect(await queryMatchById(db, id)).toMatchObject({
      status: "cancelled",
      homeScore: null,
      awayScore: null,
    });
  });

  it("database sendiri menolak data yang melanggar aturan", async () => {
    const { Merah, Putih } = t;
    await expect(
      addMatch(db, seasonId, Merah, Putih, null, "finished"),
    ).rejects.toThrow();
    await expect(addMatch(db, seasonId, Merah, Putih, [-1, 0])).rejects.toThrow();
    await expect(addMatch(db, seasonId, Merah, Merah, null)).rejects.toThrow();
  });
});
