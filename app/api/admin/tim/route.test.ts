import { beforeEach, expect, it, vi } from "vitest";

import { MATCHES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { insertTeam, updateTeam } from "@/lib/db/mutations/teams";
import { addTeams, createTestDb, type TestDb } from "@/lib/db/testing";

const state = vi.hoisted(() => ({ db: null as unknown }));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));
vi.mock("@/lib/auth/admin", () => ({
  getAdminSession: async () => ({ userId: "admin-1" }),
}));

const { revalidateTag } = await import("next/cache");
const { GET, POST } = await import("@/app/api/admin/tim/route");
const { PUT } = await import("@/app/api/admin/tim/[id]/route");

const valid = { name: "Tim Merah", shortName: "Merah", color: "#C62828" };
const request = (method: string, body: unknown) =>
  new Request("http://localhost/api/admin/tim", {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const at = (id: string | number) => ({
  params: Promise.resolve({ id: String(id) }),
});

let db: TestDb;

beforeEach(async () => {
  vi.mocked(revalidateTag).mockClear();
  db = await createTestDb();
  state.db = db;
});

it("menambah dan mengubah tim, lalu menyegarkan cache", async () => {
  const created = await POST(request("POST", valid));
  expect(created.status).toBe(201);
  const { team } = await created.json();
  expect(team).toMatchObject({ name: "Tim Merah", color: "#c62828" });

  // Nama sendiri tidak dianggap ganda.
  const updated = await PUT(request("PUT", { ...valid, shortName: "MRH" }), at(team.id));
  expect(await updated.json()).toEqual({ team: { ...team, shortName: "MRH" } });
  expect((await (await GET()).json()).teams).toEqual([{ ...team, shortName: "MRH" }]);
  expect(new Set(vi.mocked(revalidateTag).mock.calls.map(([tag]) => tag))).toEqual(
    new Set([STANDINGS_TAG, MATCHES_TAG]),
  );
});

it("menolak nama ganda, isian salah, dan tim yang tidak ada", async () => {
  const ids = await addTeams(db, ["Tim Merah", "Tim Biru"]);

  const duplicate = await POST(request("POST", { ...valid, name: "tim merah" }));
  expect(duplicate.status).toBe(422);
  expect(Object.keys((await duplicate.json()).errors)).toEqual(["name"]);
  expect((await PUT(request("PUT", valid), at(ids["Tim Biru"]))).status).toBe(422);

  const invalid = await POST(request("POST", { name: 5, shortName: "", color: "merah" }));
  expect(Object.keys((await invalid.json()).errors)).toEqual(["name", "shortName", "color"]);

  expect((await PUT(request("PUT", { ...valid, name: "Baru" }), at(999))).status).toBe(404);
  expect((await PUT(request("PUT", valid), at("abc"))).status).toBe(404);
  expect(revalidateTag).not.toHaveBeenCalled();
});

it("constraint database menangkap nama ganda yang lolos pemeriksaan", async () => {
  const ids = await addTeams(db, ["Tim Merah", "Tim Biru"]);
  const input = { name: "Tim Merah", shortName: "Merah", color: "#c62828" };
  expect(await insertTeam(db, input)).toEqual({ ok: false, reason: "duplicate" });
  expect(await updateTeam(db, ids["Tim Biru"], input)).toEqual({ ok: false, reason: "duplicate" });
});
