import { sql } from "drizzle-orm";

import type { Database, Executor } from "@/lib/db/queries/executor";
import { queryTransferWindow } from "@/lib/db/queries/transfers";
import { players, playerTransfers, seasons, teams } from "@/lib/db/schema";

export type TransferOutcome =
  | { ok: true; id: number }
  | {
      ok: false;
      reason:
        "player_not_found" | "team_not_found" | "same_team" | "window_closed";
    }
  | { ok: false; reason: "squad_full"; limit: number };

class Rejected extends Error {
  constructor(readonly outcome: Extract<TransferOutcome, { ok: false }>) {
    super(outcome.reason);
  }
}

const one = async (tx: Executor, query: ReturnType<typeof sql>) =>
  (await tx.execute(query)).rows[0] as Record<string, unknown> | undefined;

/**
 * Pindahkan pemain ke tim lain dalam satu transaksi: periksa bursa terbuka dan
 * batas pemain tim tujuan, catat riwayatnya, lalu ganti timnya.
 */
export async function transferPlayer(
  db: Database,
  input: { playerId: number; toTeamId: number },
  createdBy: string | null,
  now = new Date(),
): Promise<TransferOutcome> {
  try {
    return await db.transaction(async (tx) => {
      const player = await one(
        tx,
        sql`select ${players.teamId} as team_id, ${players.isActive} as is_active
            from ${players} where ${players.id} = ${input.playerId} for update`,
      );
      // Pemain tanpa tim liga tidak pindah lewat bursa; ia dimasukkan ke tim
      // lewat daftar pemain atau daftar tunggu.
      if (!player || player.team_id === null)
        throw new Rejected({ ok: false, reason: "player_not_found" });
      // Kunci tim tujuan supaya dua transfer bersamaan tidak sama-sama lolos batas.
      const team = await one(
        tx,
        sql`select ${teams.id} from ${teams} where ${teams.id} = ${input.toTeamId} for update`,
      );
      if (!team) throw new Rejected({ ok: false, reason: "team_not_found" });
      const fromTeamId = Number(player.team_id);
      if (fromTeamId === input.toTeamId)
        throw new Rejected({ ok: false, reason: "same_team" });
      if (!(await queryTransferWindow(tx, now)).open)
        throw new Rejected({ ok: false, reason: "window_closed" });

      const season = await one(
        tx,
        sql`select ${seasons.id} as id, ${seasons.squadLimit} as squad_limit
            from ${seasons} where ${seasons.status} = 'active'
            order by ${seasons.startDate} desc limit 1`,
      );
      const limit =
        season?.squad_limit == null ? null : Number(season.squad_limit);
      // Pemain nonaktif tidak dihitung, jadi memindahkannya tidak menambah isi tim.
      if (limit !== null && player.is_active) {
        const counted = await one(
          tx,
          sql`select count(*)::int as n from ${players}
              where ${players.teamId} = ${input.toTeamId} and ${players.isActive}`,
        );
        if (Number(counted?.n ?? 0) >= limit)
          throw new Rejected({ ok: false, reason: "squad_full", limit });
      }

      const inserted = await one(
        tx,
        sql`insert into ${playerTransfers}
              (player_id, from_team_id, to_team_id, season_id, transferred_at, created_by)
            values (${input.playerId}, ${fromTeamId}, ${input.toTeamId},
              ${season ? Number(season.id) : null}, ${now.toISOString()}::timestamptz,
              ${createdBy})
            returning id`,
      );
      await tx.execute(
        sql`update ${players} set team_id = ${input.toTeamId}
            where ${players.id} = ${input.playerId}`,
      );
      return { ok: true as const, id: Number(inserted?.id) };
    });
  } catch (error) {
    if (error instanceof Rejected) return error.outcome;
    throw error;
  }
}

/** Ganti batas pemain musim aktif. False bila belum ada musim aktif. */
export async function setSquadLimit(
  db: Executor,
  limit: number | null,
): Promise<boolean> {
  const { rows } = await db.execute(sql`
    update ${seasons} set squad_limit = ${limit}
    where ${seasons.id} = (
      select ${seasons.id} from ${seasons} where ${seasons.status} = 'active'
      order by ${seasons.startDate} desc limit 1
    )
    returning ${seasons.id}
  `);
  return rows.length > 0;
}
