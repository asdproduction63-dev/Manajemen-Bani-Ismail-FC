import { beforeEach, expect, it, vi } from "vitest";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import {
  addMatch,
  addPlayer,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";

const state = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));
vi.mock("@/lib/auth/admin", () => ({
  getAdminSession: async () => ({ userId: "admin-1" }),
}));

const { revalidateTag } = await import("next/cache");
const { PUT } = await import("@/app/api/admin/pertandingan/[id]/skor/route");

const save = (id: string | number, body: unknown) =>
  PUT(
    new Request("http://localhost", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: String(id) }) },
  );
const table = (standings: { team: { name: string }; points: number }[]) =>
  standings.map((row) => [row.team.name, row.points]);

let db: TestDb;
let seasonId: number;
let t: Record<string, number>;
let matchId: number;

beforeEach(async () => {
  vi.mocked(revalidateTag).mockClear();
  db = await createTestDb();
  state.db = db;
  seasonId = await addSeason(db);
  t = await addTeams(db, ["Merah", "Putih", "Hijau"]);
  // Sebelum laga baru: Putih memimpin.
  await addMatch(db, seasonId, t.Putih, t.Hijau, [3, 0]);
  matchId = await addMatch(db, seasonId, t.Merah, t.Putih, null);
});

it("mengisi lalu mengoreksi skor, dan klasemen ikut berubah", async () => {
  const first = await save(matchId, { homeScore: 5, awayScore: "0", status: "finished" });
  expect(first.status).toBe(200);
  const result = await first.json();
  expect(result.match).toMatchObject({ status: "finished", homeScore: 5, awayScore: 0 });
  // Merah dan Putih sama 3 poin; Merah unggul selisih gol.
  expect(table(result.standings)).toEqual([["Merah", 3], ["Putih", 3], ["Hijau", 0]]);
  expect(vi.mocked(revalidateTag).mock.calls).toEqual([
    [STANDINGS_TAG, { expire: 0 }],
    [MATCHES_TAG, { expire: 0 }],
  ]);

  const corrected = await save(matchId, { homeScore: 1, awayScore: 1, status: "finished" });
  expect(table((await corrected.json()).standings)).toEqual([["Putih", 4], ["Merah", 1], ["Hijau", 0]]);
});

it("skor laga berlangsung belum dihitung ke klasemen", async () => {
  const response = await save(matchId, { homeScore: 2, awayScore: 0, status: "live" });
  expect(table((await response.json()).standings)).toEqual([["Putih", 3], ["Merah", 0], ["Hijau", 0]]);
});

it("menolak isian salah, laga batal, dan laga yang tidak ada", async () => {
  const invalid = await save(matchId, { homeScore: -2, awayScore: 1.5, status: "scheduled" });
  expect(invalid.status).toBe(422);
  expect(Object.keys((await invalid.json()).errors).sort()).toEqual(["awayScore", "homeScore", "status"]);

  const valid = { homeScore: 1, awayScore: 0, status: "finished" };
  const cancelled = await addMatch(db, seasonId, t.Merah, t.Hijau, null, "cancelled");
  expect((await save(cancelled, valid)).status).toBe(409);
  expect((await save(9999, valid)).status).toBe(404);
  expect((await save("abc", valid)).status).toBe(404);
  expect(revalidateTag).not.toHaveBeenCalled();
});

it("menyimpan pencetak gol bersama skor dan menolak pemain tim lain", async () => {
  const andi = await addPlayer(db, t.Merah, "Andi");
  const budi = await addPlayer(db, t.Merah, "Budi");
  const caca = await addPlayer(db, t.Putih, "Caca");

  const saved = await save(matchId, {
    homeScore: 2,
    awayScore: 0,
    status: "finished",
    goals: [
      { teamId: t.Merah, scorerId: andi, assistId: budi },
      { teamId: t.Merah, scorerId: andi, assistId: null },
    ],
  });
  expect(saved.status).toBe(200);
  const body = await saved.json();
  expect(
    body.goals.map((goal: { scorer: { name: string } }) => goal.scorer.name),
  ).toEqual(["Andi", "Andi"]);

  const tooMany = await save(matchId, {
    homeScore: 0,
    awayScore: 0,
    status: "finished",
    goals: [{ teamId: t.Merah, scorerId: andi, assistId: null }],
  });
  expect(tooMany.status).toBe(422);
  expect(Object.keys((await tooMany.json()).errors)).toEqual(["goals"]);

  const wrongTeam = await save(matchId, {
    homeScore: 1,
    awayScore: 0,
    status: "finished",
    goals: [{ teamId: t.Merah, scorerId: caca, assistId: null }],
  });
  expect(wrongTeam.status).toBe(422);

  // Skor lama tetap, karena penyimpanan yang ditolak dibatalkan seluruhnya.
  const after = await save(matchId, {
    homeScore: 2,
    awayScore: 0,
    status: "finished",
  });
  expect((await after.json()).goals).toHaveLength(2);
});
