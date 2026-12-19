import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { players, teams, users } from "@/lib/db/schema";

import type { ClaimablePlayer } from "@/lib/player-option";

export type { ClaimablePlayer };

/** Pemain yang belum diakui akun lain (atau diakui `userId` sendiri), urut tim lalu nama. */
export async function queryClaimablePlayers(
  db: Executor,
  userId: string | null = null,
): Promise<ClaimablePlayer[]> {
  const { rows } = await db.execute(sql`
    select p.id, p.name, t.name as team_name
    from ${players} p left join ${teams} t on t.id = p.team_id
    where not exists (
      select 1 from ${users} u
      where u.player_id = p.id ${userId ? sql`and u.id <> ${userId}` : sql``}
    )
    order by lower(p.name), p.id
  `);
  return (rows as { id: number; name: string; team_name: string | null }[]).map(
    (row) => ({ id: Number(row.id), name: row.name, teamName: row.team_name }),
  );
}

/** Semua pemain beserta id akun yang mengakuinya, untuk halaman admin akun. */
export async function queryPlayerOwners(
  db: Executor,
): Promise<(ClaimablePlayer & { ownerId: string | null })[]> {
  const { rows } = await db.execute(sql`
    select p.id, p.name, t.name as team_name,
      (select u.id from ${users} u where u.player_id = p.id) as owner_id
    from ${players} p left join ${teams} t on t.id = p.team_id
    order by lower(p.name), p.id
  `);
  return (
    rows as {
      id: number;
      name: string;
      team_name: string | null;
      owner_id: string | null;
    }[]
  ).map((row) => ({
    id: Number(row.id),
    name: row.name,
    teamName: row.team_name,
    ownerId: row.owner_id,
  }));
}
