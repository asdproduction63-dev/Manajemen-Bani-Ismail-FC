import { globSync } from "node:fs";

import { expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/db", () => ({
  getDb: () => {
    throw new Error("database tidak boleh disentuh tanpa sesi admin");
  },
}));
vi.mock("@/lib/auth/admin", () => ({ getAdminSession: async () => null }));

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
const files = globSync("app/api/admin/**/route.ts");

it("menemukan route admin", () => {
  expect(files.length).toBeGreaterThan(0);
});

it.each(files)("%s menolak semua metode tanpa sesi admin", async (file) => {
  const route = await import(`@/${file.replaceAll("\\", "/")}`);
  const handlers = METHODS.filter((method) => method in route);
  expect(handlers.length).toBeGreaterThan(0);

  for (const method of handlers) {
    const response = await route[method](
      new Request("http://localhost", { method }),
      { params: Promise.resolve({ id: "1" }) },
    );
    expect([method, response.status]).toEqual([method, 401]);
  }
});
