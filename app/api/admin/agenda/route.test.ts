import { beforeEach, describe, expect, it, vi } from "vitest";

import { AGENDA_TAG } from "@/lib/cache-tags";
import { agendaItems } from "@/lib/db/schema";
import { addAdmin, addSeason, createTestDb, type TestDb } from "@/lib/db/testing";

const state = vi.hoisted(() => ({
  db: null as unknown,
  session: null as { userId: string } | null,
}));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));
vi.mock("@/lib/auth/admin", () => ({
  getAdminSession: async () => state.session,
}));

const { revalidateTag } = await import("next/cache");
const { GET, POST } = await import("@/app/api/admin/agenda/route");
const { PUT, DELETE } = await import("@/app/api/admin/agenda/[id]/route");

const valid = {
  title: "Latihan",
  category: "training",
  startAt: "2026-12-19T06:00",
  endAt: "2026-12-19T08:00",
  location: "Namuja",
  description: "",
};
const request = (method: string, body: unknown, type = "application/json") =>
  new Request("http://localhost/api/admin/agenda", {
    method,
    headers: { "content-type": type },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
const at = (id: string | number) => ({
  params: Promise.resolve({ id: String(id) }),
});
const del = (id: string | number) =>
  DELETE(new Request("http://localhost", { method: "DELETE" }), at(id));

let db: TestDb;

beforeEach(async () => {
  vi.mocked(revalidateTag).mockClear();
  db = await createTestDb();
  state.db = db;
  await addAdmin(db);
  state.session = { userId: "admin-1" };
});

describe("API admin agenda", () => {
  it("menolak semua permintaan tanpa sesi admin dan tidak mengubah data", async () => {
    const { item } = await (await POST(request("POST", valid))).json();
    state.session = null;

    const responses = [
      await GET(),
      await POST(request("POST", valid)),
      await PUT(request("PUT", { ...valid, title: "Diubah" }), at(item.id)),
      await del(item.id),
    ];
    expect(responses.map(({ status }) => status)).toEqual([401, 401, 401, 401]);
    const rows = await db.select().from(agendaItems);
    expect(rows.map(({ title }) => title)).toEqual(["Latihan"]);
  });

  it("tambah, baca, ubah, dan hapus, serta menyegarkan cache", async () => {
    const seasonId = await addSeason(db);
    const created = await POST(request("POST", valid));
    expect(created.status).toBe(201);
    const { item } = await created.json();
    expect(item).toMatchObject({
      title: "Latihan",
      startAt: "2026-12-18T23:00:00.000Z",
      description: null,
    });
    const [row] = await db.select().from(agendaItems);
    expect(row).toMatchObject({ seasonId, createdBy: "admin-1" });

    const updated = await PUT(
      request("PUT", { ...valid, title: "Latihan B", endAt: "" }),
      at(item.id),
    );
    expect((await updated.json()).item).toMatchObject({
      title: "Latihan B",
      endAt: null,
    });
    expect((await (await GET()).json()).items).toHaveLength(1);

    expect((await del(item.id)).status).toBe(204);
    expect((await (await GET()).json()).items).toHaveLength(0);
    expect(vi.mocked(revalidateTag).mock.calls.map(([tag]) => tag)).toEqual([
      AGENDA_TAG,
      AGENDA_TAG,
      AGENDA_TAG,
    ]);
  });

  it("menolak isian salah dengan pesan per kolom", async () => {
    const response = await POST(
      request("POST", { ...valid, title: 5, endAt: "2026-12-19T05:00" }),
    );
    expect(response.status).toBe(422);
    expect(Object.keys((await response.json()).errors)).toEqual([
      "title",
      "endAt",
    ]);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("menolak badan permintaan yang rusak atau bukan JSON", async () => {
    expect((await POST(request("POST", "{rusak"))).status).toBe(400);
    expect((await POST(request("POST", "[]"))).status).toBe(400);
    expect((await POST(request("POST", "a=1", "text/plain"))).status).toBe(415);
  });

  it("404 untuk kegiatan yang tidak ada", async () => {
    expect((await PUT(request("PUT", valid), at(999))).status).toBe(404);
    expect((await del("abc")).status).toBe(404);
    expect((await del(999)).status).toBe(404);
  });
});
