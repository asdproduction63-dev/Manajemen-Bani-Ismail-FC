import { randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";

import { accounts, sessions, users } from "../db/schema.ts";

export const PASSWORD_MIN = 10;
/** Batas bawaan Better Auth saat masuk. */
const PASSWORD_MAX = 128;

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;

export type AccountRole = "admin" | "member";
export type AccountInput = {
  username: string;
  password: string;
  role: AccountRole;
};

export function accountInputProblem({
  username,
  password,
}: Pick<AccountInput, "username" | "password">): string | null {
  const name = username.trim();
  if (name.length < USERNAME_MIN || name.length > USERNAME_MAX)
    return `Nama pengguna harus ${USERNAME_MIN} sampai ${USERNAME_MAX} karakter.`;
  if (!/^[a-z0-9_.]+$/i.test(name))
    return "Nama pengguna hanya boleh huruf, angka, titik, dan garis bawah.";
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)
    return `Kata sandi harus ${PASSWORD_MIN} sampai ${PASSWORD_MAX} karakter.`;
  return null;
}

/**
 * Membuat akun. Bila nama penggunanya sudah ada, kata sandi dan perannya
 * diganti dan semua sesi lamanya dikeluarkan.
 */
export async function saveAccount<T extends PgQueryResultHKT>(
  db: PgDatabase<T>,
  input: AccountInput,
): Promise<"created" | "updated"> {
  const problem = accountInputProblem(input);
  if (problem) throw new Error(problem);

  const name = input.username.trim();
  const username = name.toLowerCase();
  const password = await hashPassword(input.password);

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, username));
    const userId = existing?.id ?? randomUUID();
    const values = { name, role: input.role, updatedAt: new Date() };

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
      await tx.insert(users).values({
        ...values,
        id: userId,
        username,
        // Kolom wajib Better Auth. Domain .invalid tidak pernah bisa dikirimi.
        email: `${username}@akun.invalid`,
      });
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
