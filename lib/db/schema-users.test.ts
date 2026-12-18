import { beforeEach, expect, it } from "vitest";

import { sessions, users } from "@/lib/db/schema";
import { addAdmin, createTestDb, type TestDb } from "@/lib/db/testing";

let db: TestDb;
beforeEach(async () => {
  db = await createTestDb();
});

const user = (patch: object) => ({
  id: "u-1",
  name: "Pemain",
  username: "pemain",
  email: "pemain@contoh.test",
  role: "member" as const,
  ...patch,
});

it("menolak nama pengguna ganda, berhuruf besar, dan peran tak dikenal", async () => {
  await db.insert(users).values(user({}));
  for (const patch of [
    { id: "u-2", email: "lain@contoh.test" },
    { id: "u-3", email: "b@contoh.test", username: "Besar" },
    { id: "u-4", email: "c@contoh.test", username: "lain", role: "bos" },
  ])
    await expect(db.insert(users).values(user(patch))).rejects.toThrow();
  expect(await db.select().from(users)).toHaveLength(1);
});

it("menghapus akun ikut menghapus sesinya", async () => {
  const userId = await addAdmin(db);
  await db
    .insert(sessions)
    .values({ id: "s-1", userId, token: "t-1", expiresAt: new Date() });
  await db.delete(users);
  expect(await db.select().from(sessions)).toHaveLength(0);
});
