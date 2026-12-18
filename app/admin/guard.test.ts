import { globSync } from "node:fs";
import { Suspense, type ReactElement, type ReactNode } from "react";

import { beforeEach, expect, it, vi } from "vitest";

const getAdminSession = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ cacheLife: vi.fn(), cacheTag: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));
vi.mock("@/lib/auth/admin", () => ({ getAdminSession }));
vi.mock("@/lib/db", () => ({
  getDb: () => {
    throw new Error("database tidak boleh disentuh tanpa sesi admin");
  },
}));

/** Isi halaman yang dirender di dalam Suspense. */
function findContent(node: ReactNode): (() => Promise<unknown>) | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findContent(child);
      if (found) return found;
    }
    return null;
  }
  if (!node || typeof node !== "object" || !("props" in node)) return null;
  const { type, props } = node as ReactElement<{ children?: ReactNode }>;
  if (type === Suspense)
    return (props.children as ReactElement).type as () => Promise<unknown>;
  return findContent(props.children);
}

// app/admin/page.tsx hanya mengalihkan ke halaman pertandingan.
const files = globSync("app/admin/*/page.tsx");

beforeEach(() => {
  vi.restoreAllMocks();
  getAdminSession.mockReset();
});

it("menemukan halaman admin", () => {
  expect(files.length).toBeGreaterThanOrEqual(4);
});

it.each(files)("%s mengarahkan ke halaman masuk tanpa sesi", async (file) => {
  const page = await import(`@/${file.replaceAll("\\", "/")}`);
  const content = findContent(page.default())!;

  getAdminSession.mockResolvedValue(null);
  await expect(content()).rejects.toThrow("REDIRECT /masuk");

  vi.spyOn(console, "error").mockImplementation(() => {});
  getAdminSession.mockRejectedValue(new Error("database mati"));
  await expect(content()).rejects.toThrow("REDIRECT /masuk");
});
