import { beforeEach, expect, it, vi } from "vitest";

import { sessions } from "@/lib/db/schema";
import { createTestDb, type TestDb } from "@/lib/db/testing";

const state = vi.hoisted(() => ({
  auth: null as unknown,
  headers: new Headers(),
  jar: new Map<string, { value: string; options: Record<string, unknown> }>(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));
vi.mock("next/headers", () => ({
  headers: async () => state.headers,
  cookies: async () => ({
    set: (name: string, value: string, options: Record<string, unknown>) =>
      state.jar.set(name, { value, options }),
  }),
}));
vi.mock("@/lib/auth", () => ({
  getAuth: () => {
    if (!state.auth) throw new Error("database mati");
    return state.auth;
  },
}));

const { createAuth } = await import("@/lib/auth/config");
const { saveAccount } = await import("@/lib/auth/save-account");
const { getAdminSession } = await import("@/lib/auth/admin");
const { login } = await import("@/app/masuk/actions");
const { logout } = await import("@/app/admin/actions");

const PASSWORD = "kata-sandi-tes";
let db: TestDb;

const submit = (username: string, password: string) => {
  const form = new FormData();
  form.set("username", username);
  form.set("password", password);
  return login({ username: "" }, form);
};

beforeEach(async () => {
  db = await createTestDb();
  state.auth = createAuth(db, {
    BETTER_AUTH_SECRET: "rahasia-khusus-tes-yang-cukup-panjang",
  });
  state.headers = new Headers({
    host: "localhost:3000",
    origin: "http://localhost:3000",
  });
  state.jar.clear();
  await saveAccount(db, {
    username: "panitia",
    password: PASSWORD,
    role: "admin",
  });
  await saveAccount(db, {
    username: "pemain",
    password: PASSWORD,
    role: "member",
  });
});

it("admin masuk, mendapat kuki sesi yang diterima API admin", async () => {
  await expect(submit(" Panitia ", PASSWORD)).rejects.toThrow(
    "REDIRECT /admin/pertandingan",
  );
  const [[name, { value, options }]] = [...state.jar];
  expect(options).toMatchObject({ httpOnly: true, path: "/" });
  expect(options.maxAge).toBe(7 * 24 * 60 * 60);

  state.headers.set("cookie", `${name}=${encodeURIComponent(value)}`);
  expect(await getAdminSession()).not.toBeNull();
});

it("keluar mencabut sesi, jadi salinan kukinya tidak berlaku lagi", async () => {
  await expect(submit("panitia", PASSWORD)).rejects.toThrow("REDIRECT");
  const [[name, { value }]] = [...state.jar];
  state.headers.set("cookie", `${name}=${encodeURIComponent(value)}`);
  expect(await getAdminSession()).not.toBeNull();

  await expect(logout()).rejects.toThrow("REDIRECT /masuk");
  expect(state.jar.get(name)).toMatchObject({
    value: "",
    options: { maxAge: 0 },
  });
  expect(await db.select().from(sessions)).toHaveLength(0);
  expect(await getAdminSession()).toBeNull();
});

it("pemain mendapat sesi area pemain, tetapi tetap ditolak API admin", async () => {
  await expect(submit("pemain", PASSWORD)).rejects.toThrow("REDIRECT /pemain");
  expect(state.jar.size).toBe(1);
  expect(await db.select().from(sessions)).toHaveLength(1);
  const [[name, { value }]] = [...state.jar];
  state.headers.set("cookie", `${name}=${encodeURIComponent(value)}`);
  expect(await getAdminSession()).toBeNull();
});

it("menjelaskan akun salah, terlalu sering mencoba, dan gangguan server", async () => {
  expect((await submit("ada spasi", "x")).error).toContain("salah");
  state.headers.set("x-forwarded-for", "203.0.113.5");
  for (let index = 0; index < 5; index++)
    expect((await submit("panitia", "keliru")).error).toContain("salah");
  expect((await submit("panitia", PASSWORD)).error).toContain("Terlalu banyak");

  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  state.auth = null;
  expect((await submit("panitia", PASSWORD)).error).toContain("bermasalah");
  log.mockRestore();
  expect(state.jar.size).toBe(0);
});
