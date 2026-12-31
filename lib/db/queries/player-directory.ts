import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { players, users } from "@/lib/db/schema";

export type DirectoryPlayer = {
  id: number;
  /** Tim liga saat ini; kosong untuk pemain umum. */
  teamId: number | null;
  name: string;
  position: string | null;
  isActive: boolean;
  goals: number;
  assists: number;
  hasAccount: boolean;
};

/** Semua pemain dengan jumlah gol dan assist sepanjang data, untuk halaman admin. */
export async function queryPlayerDirectory(
  db: Executor,
): Promise<DirectoryPlayer[]> {
  const { rows } = await db.execute(sql`
    select p.id, p.team_id, p.name, p.position, p.is_active,
      (select count(*) from match_goals g where g.scorer_id = p.id and not g.is_own_goal) as goals,
      (select count(*) from match_goals g where g.assist_id = p.id) as assists,
      exists (select 1 from ${users} u where u.player_id = p.id) as has_account
    from ${players} p
    order by p.name, p.id
  `);
  return (
    rows as {
      id: number;
      team_id: number | null;
      name: string;
      position: string | null;
      is_active: boolean;
      goals: number | string;
      assists: number | string;
      has_account: boolean;
    }[]
  ).map((row) => ({
    id: Number(row.id),
    teamId: row.team_id === null ? null : Number(row.team_id),
    name: row.name,
    position: row.position,
    isActive: Boolean(row.is_active),
    goals: Number(row.goals),
    assists: Number(row.assists),
    hasAccount: Boolean(row.has_account),
  }));
}

/** Tim liga satu pemain: undefined bila pemainnya tidak ada, null bila tanpa tim. */
export async function findPlayerTeam(
  db: Executor,
  id: number,
): Promise<number | null | undefined> {
  const { rows } = await db.execute(
    sql`select team_id from ${players} where id = ${id}`,
  );
  const row = rows[0] as { team_id: number | null } | undefined;
  if (!row) return undefined;
  return row.team_id === null ? null : Number(row.team_id);
}

/** Nama semua pemain, untuk menolak nama ganda di daftar umum. */
export async function queryPlayerNames(
  db: Executor,
): Promise<{ id: number; name: string }[]> {
  const { rows } = await db.execute(sql`select id, name from ${players}`);
  return (rows as { id: number; name: string }[]).map((row) => ({
    id: Number(row.id),
    name: row.name,
  }));
}
