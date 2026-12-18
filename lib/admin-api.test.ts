import { afterEach, expect, it, vi } from "vitest";

import { sendAdmin } from "@/lib/admin-api";

const reply = (response: Response | Error) => {
  const fetch = vi.fn(async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  vi.stubGlobal("fetch", fetch);
  return fetch;
};
afterEach(() => vi.unstubAllGlobals());

it("mengirim JSON dan mengembalikan balasan server", async () => {
  const fetch = reply(Response.json({ team: { id: 7 } }, { status: 201 }));
  expect(await sendAdmin("POST", "tim", { name: "Merah" })).toEqual({
    ok: true,
    data: { team: { id: 7 } },
  });
  expect(fetch).toHaveBeenCalledWith("/api/admin/tim", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: '{"name":"Merah"}',
  });
});

it("menerima balasan kosong setelah menghapus", async () => {
  reply(new Response(null, { status: 204 }));
  expect((await sendAdmin("DELETE", "agenda/1")).ok).toBe(true);
});

it("meneruskan galat per isian dan mengenali sesi yang habis", async () => {
  reply(
    Response.json(
      { error: "Periksa.", errors: { name: "Ganda." } },
      { status: 422 },
    ),
  );
  expect(await sendAdmin("PUT", "tim/1", {})).toEqual({
    ok: false,
    failure: { error: "Periksa.", errors: { name: "Ganda." } },
  });
  reply(Response.json({ error: "Masuk dulu." }, { status: 401 }));
  expect(await sendAdmin("PUT", "tim/1", {})).toMatchObject({
    failure: { needsLogin: true },
  });
});

it("menjelaskan saat server tidak menjawab atau balasannya rusak", async () => {
  for (const response of [
    new TypeError("Failed to fetch"),
    new Response("<html>", { status: 502 }),
  ]) {
    reply(response);
    expect(await sendAdmin("PUT", "tim/1", {})).toMatchObject({
      ok: false,
      failure: { error: expect.stringContaining("Tidak ada jawaban") },
    });
  }
});
