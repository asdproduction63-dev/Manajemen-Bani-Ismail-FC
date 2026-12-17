import { randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { accounts, sessions, users } from "../db/schema.ts";

export const PASSWORD_MIN = 10;
/** Batas bawaan Better Auth saat masuk. */
const PASSWORD_MAX = 128;

export type AdminInput = { name: string; email: string; password: string };

export function adminInputProblem({
  name,
  email,
  password,
}: AdminInput): string | null {
  if (!name.trim()) return "Nama belum diisi.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    return "Email tidak valid.";
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)
    return `Kata sandi harus ${PASSWORD_MIN} sampai ${PASSWORD_MAX} karakter.`;
  return null;
}

/**
 * Membuat akun admin. Bila emailnya sudah terdaftar, kata sandinya diganti dan
 * semua sesi lamanya dikeluarkan.
 */
export async function saveAdmin<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  input: AdminInput,
): Promise<"created" | "updated"> {
  const problem = adminInputProblem(input);
  if (problem) throw new Error(problem);

  const name = input.name.trim();
  // Better Auth mencari email dalam huruf kecil.
  const email = input.email.trim().toLowerCase();
  const password = await hashPassword(input.password);

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email));
    const userId = existing?.id ?? randomUUID();
    const values = { name, role: "admin", updatedAt: new Date() };

    if (existing) {
      await tx.update(users).set(values).where(eq(users.id, userId));
      await tx.delete(sessions).where(eq(sessions.userId, userId));
      await tx
        .delete(accounts)
        .where(
          and(
            eq(accounts.userId, userId),
            eq(accounts.providerId, "credential"),
          ),
        );
    } else {
      await tx
        .insert(users)
        .values({ ...values, id: userId, email, emailVerified: true });
    }
    await tx.insert(accounts).values({
      id: randomUUID(),
      userId,
      accountId: userId,
      providerId: "credential",
      password,
    });
    return existing ? "updated" : "created";
  });
}
