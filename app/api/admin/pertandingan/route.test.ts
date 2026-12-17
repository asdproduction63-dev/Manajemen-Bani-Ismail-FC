import { beforeEach, expect, it, vi } from "vitest";

import { MATCHES_TAG } from "@/lib/cache-tags";
import { matches } from "@/lib/db/schema";
import {
  addAdmin,
  addMatch,
  addSeason,
  addTeams,
  createTestDb,
  type TestDb,
} from "@/lib/db/testing";

const state = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));
vi.mock("@/lib/auth/admin", () => ({
  getAdminSession: async () => ({ userId: "admin-1" }),
}));

const { revalidateTag } = await import("next/cache");
const { GET, POST } = await import("@/app/api/admin/pertandingan/route");
const { PUT } = await import("@/app/api/admin/pertandingan/[id]/route");

const request = (method: string, body: unknown) =>
  new Request("http://localhost/api/admin/pertandingan", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const at = (id: string | number) => ({
  params: Promise.resolve({ id: String(id) }),
});

let db: TestDb;
let seasonId: number;
let team: Record<string, number>;
const valid = (patch: object = {}) => ({
  homeTeamId: team.A,
  awayTeamId: String(team.B),
  matchDate: "2026-12-20T05:45",
  venue: "Namuja",
  status: "scheduled",
  notes: "",
  ...patch,
});

beforeEach(async () => {
  vi.mocked(revalidateTag).mockClear();
  db = await createTestDb();
  state.db = db;
  await addAdmin(db);
  seasonId = await addSeason(db);
  team = await addTeams(db, ["A", "B", "C"]);
});

it("menjadwalkan, mengubah, membatalkan, dan menghidupkan lagi laga", async () => {
  const created = await POST(request("POST", valid()));
  expect(created.status).toBe(201);
  const { match } = await created.json();
  expect(match).toMatchObject({
    matchDate: "2026-12-19T22:45:00.000Z",
    status: "scheduled",
    notes: null,
  });
  const [row] = await db.select().from(matches);
  expect(row).toMatchObject({ seasonId, createdBy: "admin-1" });

  const cancelled = await PUT(
    request("PUT", valid({ status: "cancelled", notes: "Hujan" })),
    at(match.id),
  );
  expect((await cancelled.json()).match).toMatchObject({
    status: "cancelled",
    notes: "Hujan",
  });
  const revived = await PUT(request("PUT", valid({ awayTeamId: team.C })), at(match.id));
  expect((await revived.json()).match).toMatchObject({
    status: "scheduled",
    awayTeam: { name: "C" },
  });
  expect((await (await GET()).json()).matches).toHaveLength(1);
  expect(revalidateTag).toHaveBeenCalledWith(MATCHES_TAG, { expire: 0 });
});

it("menolak jam bentrok dan isian salah tanpa menyimpan", async () => {
  const id = await addMatch(db, seasonId, team.A, team.C, null, "scheduled", "2026-12-20T05:45:00+07:00");

  const clash = await POST(request("POST", valid()));
  expect(clash.status).toBe(422);
  expect((await clash.json()).errors.matchDate).toContain("Bentrok dengan A lawan C");
  const invalid = await POST(
    request("POST", valid({ homeTeamId: 999, matchDate: 5, status: "finished" })),
  );
  expect(Object.keys((await invalid.json()).errors).sort()).toEqual([
    "homeTeamId",
    "matchDate",
    "status",
  ]);
  // Laga itu sendiri tidak dihitung bentrok dengan dirinya.
  expect((await PUT(request("PUT", valid()), at(id))).status).toBe(200);
  expect(await db.select().from(matches)).toHaveLength(1);
});

it("laga live dan selesai tidak bisa diubah jadwalnya", async () => {
  const finished = await addMatch(db, seasonId, team.A, team.B, [3, 1]);
  const live = await addMatch(db, seasonId, team.A, team.B, [1, 0], "live");
  for (const id of [finished, live]) {
    const response = await PUT(request("PUT", valid({ status: "cancelled" })), at(id));
    expect(response.status).toBe(409);
  }
  const rows = await db.select().from(matches);
  expect(rows.map(({ status, homeScore }) => [status, homeScore]).sort()).toEqual([
    ["finished", 3],
    ["live", 1],
  ]);
  expect(revalidateTag).not.toHaveBeenCalled();
});

it("404 untuk laga yang tidak ada, 409 tanpa musim aktif", async () => {
  expect((await PUT(request("PUT", valid()), at(999))).status).toBe(404);
  expect((await PUT(request("PUT", valid()), at("abc"))).status).toBe(404);
  state.db = await createTestDb();
  expect((await POST(request("POST", valid()))).status).toBe(409);
});
