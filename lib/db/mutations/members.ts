import { randomUUID } from "node:crypto";

import { hashPassword } from "better-auth/crypto";
import { sql } from "drizzle-orm";

import type { Database, Executor } from "@/lib/db/queries/executor";
import { accounts, players, users } from "@/lib/db/schema";
import type { Point } from "@/lib/geo";
import type { SignUpInput } from "@/lib/member-form";

export type CreateMemberOutcome =
  | { ok: true; userId: string }
  | {
      ok: false;
      reason: "username_taken" | "player_taken" | "player_not_found";
    };

class Rejected extends Error {
  constructor(
    readonly reason: Extract<CreateMemberOutcome, { ok: false }>["reason"],
  ) {
    super(reason);
  }
}

/** Akun pemain baru (peran member), langsung aktif. */
export async function createMemberAccount(
  db: Database,
  input: SignUpInput,
): Promise<CreateMemberOutcome> {
  const password = await hashPassword(input.password);
  try {
    return await db.transaction(async (tx) => {
      const taken = await tx.execute(
        sql`select 1 from ${users} where ${users.username} = ${input.username}`,
      );
      if (taken.rows.length > 0) throw new Rejected("username_taken");
      if (input.playerId !== null)
        await assertClaimable(tx, input.playerId, null);

      const userId = randomUUID();
      await tx.execute(sql`
        insert into ${users} (id, name, username, email, role, player_id)
        values (${userId}, ${input.name}, ${input.username},
          ${`${input.username}@akun.invalid`}, 'member', ${input.playerId})
      `);
      await tx.execute(sql`
        insert into ${accounts} (id, user_id, account_id, provider_id, password)
        values (${randomUUID()}, ${userId}, ${userId}, 'credential', ${password})
      `);
      return { ok: true as const, userId };
    });
  } catch (error) {
    if (error instanceof Rejected) return { ok: false, reason: error.reason };
    // Dua pendaftaran bersamaan dengan nama atau pemain yang sama.
    const code =
      (error as { code?: string }).code ??
      (error as { cause?: { code?: string } }).cause?.code;
    if (code === "23505") {
      const text = String(error);
      return {
        ok: false,
        reason: text.includes("player") ? "player_taken" : "username_taken",
      };
    }
    throw error;
  }
}

async function assertClaimable(
  tx: Executor,
  playerId: number,
  userId: string | null,
) {
  const found = await tx.execute(
    sql`select 1 from ${players} where ${players.id} = ${playerId}`,
  );
  if (found.rows.length === 0) throw new Rejected("player_not_found");
  const owner = await tx.execute(sql`
    select ${users.id} as id from ${users}
    where ${users.playerId} = ${playerId}
      ${userId ? sql`and ${users.id} <> ${userId}` : sql``}
  `);
  if (owner.rows.length > 0) throw new Rejected("player_taken");
}

export type MemberProfile = {
  userId: string;
  name: string;
  username: string;
  role: "admin" | "member";
  playerId: number | null;
  home: Point | null;
};

export async function findMemberProfile(
  db: Executor,
  userId: string,
): Promise<MemberProfile | null> {
  const { rows } = await db.execute(sql`
    select id, name, username, role, player_id, home_lat, home_lng
    from ${users} where id = ${userId}
  `);
  const row = rows[0] as
    | {
        id: string;
        name: string;
        username: string;
        role: "admin" | "member";
        player_id: number | null;
        home_lat: number | null;
        home_lng: number | null;
      }
    | undefined;
  if (!row) return null;
  return {
    userId: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
    playerId: row.player_id === null ? null : Number(row.player_id),
    home:
      row.home_lat === null || row.home_lng === null
        ? null
        : { lat: Number(row.home_lat), lng: Number(row.home_lng) },
  };
}

/** Ganti pemain yang diakui akun ini; null melepasnya. */
export async function claimPlayer(
  db: Database,
  userId: string,
  playerId: number | null,
): Promise<"ok" | "player_taken" | "player_not_found"> {
  try {
    await db.transaction(async (tx) => {
      if (playerId !== null) await assertClaimable(tx, playerId, userId);
      await tx.execute(
        sql`update ${users} set player_id = ${playerId}, updated_at = now() where id = ${userId}`,
      );
    });
    return "ok";
  } catch (error) {
    if (error instanceof Rejected && error.reason !== "username_taken")
      return error.reason;
    const code = (error as { cause?: { code?: string } }).cause?.code;
    if (code === "23505") return "player_taken";
    throw error;
  }
}

export async function saveHome(
  db: Executor,
  userId: string,
  home: Point | null,
) {
  await db.execute(sql`
    update ${users} set home_lat = ${home?.lat ?? null}, home_lng = ${home?.lng ?? null},
      updated_at = now()
    where id = ${userId}
  `);
}
