import { beforeEach, describe, expect, it, vi } from "vitest";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import {
  addMatch,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";

const state = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));

const { updateTag } = await import("next/cache");
const { saveMatchResult } = await import("@/lib/league/save-result");

let db: TestDb;
let t: Record<string, number>;
let matchId: number;

beforeEach(async () => {
  vi.mocked(updateTag).mockClear();
  db = await createTestDb();
  state.db = db;
  const seasonId = await addSeason(db);
  t = await addTeams(db, ["Merah", "Putih", "Hijau"]);
  // Sebelum laga baru: Putih memimpin.
  await addMatch(db, seasonId, t.Putih, t.Hijau, [3, 0]);
  matchId = await addMatch(db, seasonId, t.Merah, t.Putih, null);
});

describe("saveMatchResult", () => {
  it("menyimpan hasil, mengedarkan ulang cache, dan mengembalikan klasemen baru", async () => {
    const result = await saveMatchResult({
      matchId: String(matchId),
      status: "finished",
      homeScore: "5",
      awayScore: "0",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.match).toMatchObject({ id: matchId, status: "finished", homeScore: 5, awayScore: 0 });
    // Merah menang 5-0 atas Putih, jadi Merah naik ke puncak.
    expect(result.standings.map((row) => [row.team.name, row.points])).toEqual([
      ["Merah", 3],
      ["Putih", 3],
      ["Hijau", 0],
    ]);
    expect(vi.mocked(updateTag).mock.calls.map(([tag]) => tag).sort()).toEqual(
      [MATCHES_TAG, STANDINGS_TAG].sort(),
    );
  });

  it("tidak menyentuh cache bila input tidak valid", async () => {
    const result = await saveMatchResult({
      matchId: String(matchId),
      status: "finished",
      homeScore: "-2",
      awayScore: "1",
    });
    expect(result).toEqual({
      ok: false,
      errors: { homeScore: "Skor kandang tidak boleh negatif." },
    });
    expect(updateTag).not.toHaveBeenCalled();
  });

  it("menolak laga yang tidak ada tanpa menyentuh cache", async () => {
    const result = await saveMatchResult({ matchId: 9999, status: "finished", homeScore: 1, awayScore: 0 });
    expect(result).toEqual({ ok: false, errors: { matchId: "Pertandingan tidak ditemukan." } });
    expect(updateTag).not.toHaveBeenCalled();
  });
});
