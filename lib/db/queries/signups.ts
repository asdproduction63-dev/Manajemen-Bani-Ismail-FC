import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { players, seriesSignups, teams, users } from "@/lib/db/schema";

export type Signup = {
  userId: string;
  name: string;
  /** Tim pemain yang diakui akun ini, bila ada. */
  teamName: string | null;
  createdAt: string;
};

/** Yang mendaftar ikut satu series, urut waktu daftar. */
export async function querySignups(
  db: Executor,
  seriesId: number,
): Promise<Signup[]> {
  const { rows } = await db.execute(sql`
    select s.user_id, coalesce(p.name, u.name) as name, t.name as team_name,
      s.created_at
    from ${seriesSignups} s
    join ${users} u on u.id = s.user_id
    left join ${players} p on p.id = u.player_id
    left join ${teams} t on t.id = p.team_id
    where s.series_id = ${seriesId}
    order by s.created_at, s.id
  `);
  return (
    rows as {
      user_id: string;
      name: string;
      team_name: string | null;
      created_at: Date | string;
    }[]
  ).map((row) => ({
    userId: row.user_id,
    name: row.name,
    teamName: row.team_name,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}
