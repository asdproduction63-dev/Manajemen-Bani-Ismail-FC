import { hashPassword } from "better-auth/crypto";
import { sql } from "drizzle-orm";

import type { Database, Executor } from "@/lib/db/queries/executor";
import {
  accounts,
  players,
  seriesSignups,
  sessions,
  teams,
  users,
} from "@/lib/db/schema";

export type MemberAccount = {
  id: string;
  name: string;
  username: string;
  role: "admin" | "member";
  playerId: number | null;
  playerName: string | null;
  teamName: string | null;
  signups: number;
  createdAt: string;
};

/** Semua akun, pemain dulu lalu admin, urut nama. */
export async function queryAccounts(db: Executor): Promise<MemberAccount[]> {
  const { rows } = await db.execute(sql`
    select u.id, u.name, u.username, u.role, u.player_id, p.name as player_name,
      t.name as team_name, u.created_at,
      (select count(*)::int from ${seriesSignups} s where s.user_id = u.id) as signups
    from ${users} u
    left join ${players} p on p.id = u.player_id
    left join ${teams} t on t.id = p.team_id
    order by (u.role = 'admin'), lower(u.name), u.username
  `);
  return (
    rows as {
      id: string;
      name: string;
      username: string;
      role: "admin" | "member";
      player_id: number | null;
      player_name: string | null;
      team_name: string | null;
      signups: number;
      created_at: Date | string;
    }[]
  ).map((row) => ({
    id: row.id,
    name: row.name,
    username: row.username,
    role: row.role,
    playerId: row.player_id === null ? null : Number(row.player_id),
    playerName: row.player_name,
    teamName: row.team_name,
    signups: Number(row.signups),
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

const isMember = async (db: Executor, userId: string) => {
  const { rows } = await db.execute(
    sql`select role from ${users} where id = ${userId}`,
  );
  const row = rows[0] as { role: string } | undefined;
  return row ? row.role === "member" : null;
};

/** Ganti kata sandi akun pemain dan keluarkan semua sesinya. */
export async function resetMemberPassword(
  db: Database,
  userId: string,
  password: string,
): Promise<"ok" | "not_found" | "not_member"> {
  const member = await isMember(db, userId);
  if (member === null) return "not_found";
  if (!member) return "not_member";
  const hash = await hashPassword(password);
  await db.transaction(async (tx) => {
    await tx.execute(sql`
      update ${accounts} set password = ${hash}, updated_at = now()
      where user_id = ${userId} and provider_id = 'credential'
    `);
    await tx.execute(sql`delete from ${sessions} where user_id = ${userId}`);
  });
  return "ok";
}

/** Hapus akun pemain beserta sesi dan pendaftarannya. Pemainnya tetap ada. */
export async function deleteMemberAccount(
  db: Executor,
  userId: string,
): Promise<"ok" | "not_found" | "not_member"> {
  const member = await isMember(db, userId);
  if (member === null) return "not_found";
  if (!member) return "not_member";
  await db.execute(
    sql`delete from ${users} where id = ${userId} and role = 'member'`,
  );
  return "ok";
}
