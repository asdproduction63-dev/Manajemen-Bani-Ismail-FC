import { eq } from "drizzle-orm";
import { beforeEach, expect, it, vi } from "vitest";

import { accounts, sessions, users } from "@/lib/db/schema";
import { addTeams, createTestDb, type TestDb } from "@/lib/db/testing";

const state = vi.hoisted(() => ({
  auth: null as unknown,
  db: null as unknown,
  headers: new Headers(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => state.headers }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: () => state.db }));
vi.mock("@/lib/auth", () => ({ getAuth: () => state.auth }));

const { createAuth } = await import("@/lib/auth/config");
const { saveAccount } = await import("@/lib/auth/save-account");
const { getAdminSession } = await import("@/lib/auth/admin");
const { GET } = await import("@/app/api/admin/tim/route");
const { GET: getSession } = await import("@/app/api/admin/sesi/route");

const SECRET = "rahasia-khusus-tes-yang-cukup-panjang";
const admin = {
  username: "Panitia",
  password: "kata-sandi-tes",
  role: "admin",
} as const;

let db: TestDb;
let auth: ReturnType<typeof createAuth>;

const post = (
  path: string,
  body: object,
  headers: Record<string, string> = {},
) =>
  auth.handler(
    new Request(`http://localhost:3000/api/auth/${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        host: "localhost:3000",
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  );
const signIn = (password: string = admin.password, username = "panitia") =>
  post("sign-in/username", { username, password });
const cookieOf = (response: Response) =>
  response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");

beforeEach(async () => {
  db = await createTestDb();
  auth = createAuth(db, { BETTER_AUTH_SECRET: SECRET });
  state.db = db;
  state.auth = auth;
  state.headers = new Headers({ host: "localhost:3000" });
  await saveAccount(db, admin);
});

it("admin yang masuk bisa membuka API admin, dan tertolak lagi setelah keluar", async () => {
  await addTeams(db, ["Merah"]);
  expect((await GET()).status).toBe(401);

  const response = await signIn();
  expect(response.status).toBe(200);
  expect(response.headers.getSetCookie()[0]).toMatch(/HttpOnly/i);
  const cookie = cookieOf(response);
  state.headers.set("cookie", cookie);

  const [user] = await db.select().from(users);
  expect(await getAdminSession()).toEqual({
    userId: user.id,
    username: "panitia",
  });
  const allowed = await GET();
  expect(allowed.status).toBe(200);
  expect((await allowed.json()).teams).toHaveLength(1);
  const active = await getSession();
  expect(active.headers.get("cache-control")).toBe("no-store");
  expect(await active.json()).toEqual({ admin: { username: "panitia" } });

  expect((await post("sign-out", {}, { cookie })).status).toBe(200);
  expect((await GET()).status).toBe(401);
  expect((await getSession()).status).toBe(401);
});

it("menolak kata sandi salah dan pendaftaran umum", async () => {
  expect((await signIn("kata-sandi-lain")).status).toBe(401);
  expect((await signIn(admin.password, "orang.lain")).status).toBe(401);

  const signUp = await post("sign-up/email", {
    name: "Orang",
    email: "orang@contoh.test",
    password: "kata-sandi-orang",
    role: "admin",
  });
  expect(signUp.ok).toBe(false);
  for (const [path, body] of [
    [
      "sign-in/email",
      { email: "panitia@akun.invalid", password: admin.password },
    ],
    ["is-username-available", { username: "panitia" }],
  ] as const)
    expect((await post(path, body)).ok).toBe(false);
  expect(await db.select().from(users)).toHaveLength(1);
});

it("menolak kuki yang diubah, sesi kedaluwarsa, dan akun bukan admin", async () => {
  const cookie = cookieOf(await signIn());
  state.headers.set(
    "cookie",
    cookie.replace(/=(.)/, (_, c) => `=${c === "a" ? "b" : "a"}`),
  );
  expect(await getAdminSession()).toBeNull();

  state.headers.set("cookie", cookie);
  await db.update(users).set({ role: "member" });
  expect(await getAdminSession()).toBeNull();

  await db.update(users).set({ role: "admin" });
  expect(await getAdminSession()).not.toBeNull();
  await db.update(sessions).set({ expiresAt: new Date(0) });
  expect(await getAdminSession()).toBeNull();
});

it("mengganti kata sandi mengeluarkan sesi lama dan tidak menyimpan teks aslinya", async () => {
  state.headers.set("cookie", cookieOf(await signIn()));
  expect(await saveAccount(db, { ...admin, password: "kata-sandi-baru" })).toBe(
    "updated",
  );

  expect(await getAdminSession()).toBeNull();
  expect((await signIn()).status).toBe(401);
  expect((await signIn("kata-sandi-baru")).status).toBe(200);
  const rows = await db
    .select()
    .from(accounts)
    .where(eq(accounts.providerId, "credential"));
  expect(rows).toHaveLength(1);
  expect(rows[0].password).not.toContain("kata-sandi-baru");
});

it("menolak isian akun yang salah dan rahasia yang kosong", async () => {
  await expect(
    saveAccount(db, { ...admin, password: "pendek" }),
  ).rejects.toThrow("Kata sandi");
  await expect(
    saveAccount(db, { ...admin, username: "ada spasi" }),
  ).rejects.toThrow("Nama pengguna");
  expect(() => createAuth(db, {})).toThrow("BETTER_AUTH_SECRET");
});

it("kuki hanya lewat HTTPS di Vercel dan alamat lain ditolak", async () => {
  auth = createAuth(db, {
    BETTER_AUTH_SECRET: SECRET,
    VERCEL_URL: "liga.vercel.app",
  });
  const send = (host: string) =>
    auth.handler(
      new Request(`https://${host}/api/auth/sign-in/username`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: `https://${host}`,
          host,
        },
        body: JSON.stringify({ username: "panitia", password: admin.password }),
      }),
    );
  const response = await send("liga.vercel.app");
  expect(response.status).toBe(200);
  expect(response.headers.getSetCookie()[0]).toMatch(/^__Secure-.*; Secure/i);
  expect(
    await send("penipu.test").then(
      ({ ok }) => ok,
      () => false,
    ),
  ).toBe(false);
});

it("membatasi percobaan masuk beruntun dari satu alamat", async () => {
  const attempt = (ip: string) =>
    post(
      "sign-in/username",
      { username: "panitia", password: "salah-terus" },
      { "x-forwarded-for": ip },
    ).then(({ status }) => status);

  const statuses: number[] = [];
  for (let index = 0; index < 6; index++)
    statuses.push(await attempt("203.0.113.5"));
  expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
  expect(await attempt("203.0.113.9")).toBe(401);
});
