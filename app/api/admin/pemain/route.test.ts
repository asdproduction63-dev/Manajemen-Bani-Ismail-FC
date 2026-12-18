import { beforeEach, expect, it, vi } from "vitest";

import { STANDINGS_TAG } from "@/lib/cache-tags";
import {
  addPlayer,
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
const { GET, POST } = await import("@/app/api/admin/pemain/route");
const { PUT } = await import("@/app/api/admin/pemain/[id]/route");

const send = (method: string, url: string, body: unknown) =>
  new Request(`http://localhost/api/admin/${url}`, {
    method,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
const add = (teamId: number | string, body: unknown) =>
  POST(send("POST", `pemain?tim=${teamId}`, body));
const update = (id: number | string, body: unknown) =>
  PUT(send("PUT", `pemain/${id}`, body), {
    params: Promise.resolve({ id: String(id) }),
  });

let db: TestDb;
let t: Record<string, number>;

beforeEach(async () => {
  vi.mocked(revalidateTag).mockClear();
  db = await createTestDb();
  state.db = db;
  t = await addTeams(db, ["Merah", "Putih"]);
});

it("menambah pemain ke tim dan mengedarkan ulang klasemen", async () => {
  const response = await add(t.Merah, {
    name: "Andi",
    jerseyNumber: 9,
    status: "aktif",
  });
  expect(response.status).toBe(201);
  expect((await response.json()).player).toMatchObject({
    name: "Andi",
    jerseyNumber: 9,
    isActive: true,
    teamId: t.Merah,
  });
  expect(revalidateTag).toHaveBeenCalledWith(STANDINGS_TAG, { expire: 0 });

  const list = await (await GET()).json();
  expect(list.players).toHaveLength(1);
});

it("menolak nama ganda di tim yang sama, tetapi boleh di tim lain", async () => {
  await addPlayer(db, t.Merah, "Andi");
  const duplicate = await add(t.Merah, { name: "andi", status: "aktif" });
  expect(duplicate.status).toBe(422);
  expect((await add(t.Putih, { name: "Andi", status: "aktif" })).status).toBe(
    201,
  );
});

it("mengubah dan menonaktifkan pemain", async () => {
  const id = await addPlayer(db, t.Merah, "Andi");
  const response = await update(id, {
    name: "Andi Saputra",
    jerseyNumber: "",
    status: "nonaktif",
  });
  expect(response.status).toBe(200);
  expect((await response.json()).player).toMatchObject({
    name: "Andi Saputra",
    jerseyNumber: null,
    isActive: false,
  });
});

it("tim atau pemain yang tidak ada dijawab 404", async () => {
  const body = { name: "Andi", status: "aktif" };
  expect((await add(9999, body)).status).toBe(404);
  expect((await add("abc", body)).status).toBe(404);
  expect((await update(9999, body)).status).toBe(404);
  expect(revalidateTag).not.toHaveBeenCalled();
});
