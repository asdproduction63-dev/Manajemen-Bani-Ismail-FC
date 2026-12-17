import { expect, it, vi } from "vitest";

import { matches } from "@/lib/db/schema";
import { addMatch, addSeason, addTeams, createTestDb } from "@/lib/db/testing";

const state = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));
vi.mock("@/lib/auth/admin", () => ({
  getAdminSession: async () => ({ userId: "admin-1" }),
}));

const { GET } = await import("@/app/api/admin/pertandingan/[id]/preview/route");

const preview = (id: string | number, query: string) =>
  GET(new Request(`http://localhost/preview?${query}`), {
    params: Promise.resolve({ id: String(id) }),
  });

it("menghitung dampak skor tanpa menyimpannya", async () => {
  const db = await createTestDb();
  state.db = db;
  const seasonId = await addSeason(db);
  const t = await addTeams(db, ["A", "B", "C"]);
  const id = await addMatch(db, seasonId, t.A, t.C, null);
  const cancelled = await addMatch(db, seasonId, t.A, t.B, null, "cancelled");
  const score = "homeScore=0&awayScore=2&status=finished";

  const response = await preview(id, score);
  expect(response.status).toBe(200);
  const { standings } = await response.json();
  expect(
    standings.map((row: { team: { name: string }; positionChange: number; pointsChange: number }) => [
      row.team.name,
      row.positionChange,
      row.pointsChange,
    ]),
  ).toEqual([
    ["C", 2, 3],
    ["B", 0, 0],
    ["A", -2, 0],
  ]);
  const rows = await db.select().from(matches);
  expect(rows.map(({ status, homeScore }) => [status, homeScore])).toEqual([
    ["scheduled", null],
    ["cancelled", null],
  ]);

  const invalid = await preview(id, "homeScore=x");
  expect(invalid.status).toBe(422);
  expect(Object.keys((await invalid.json()).errors).sort()).toEqual(["awayScore", "homeScore", "status"]);
  expect((await preview(cancelled, score)).status).toBe(409);
  expect((await preview(999, score)).status).toBe(404);
  expect((await preview("abc", score)).status).toBe(404);
});
