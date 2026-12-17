import { desc, eq, sql, type SQL } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { seasons } from "@/lib/db/schema";

export type SeasonSummary = { id: number; name: string };

/** Musim berstatus active yang paling baru dimulai. */
export async function findActiveSeason(
  db: Executor,
): Promise<SeasonSummary | null> {
  return findSeason(db, eq(seasons.status, "active"));
}

export async function findSeasonById(
  db: Executor,
  id: number,
): Promise<SeasonSummary | null> {
  return findSeason(db, eq(seasons.id, id));
}

/** Musim yang diminta, atau musim aktif bila id tidak diberikan. */
export async function resolveSeason(
  db: Executor,
  id: number | null,
): Promise<SeasonSummary | null> {
  return id ? findSeasonById(db, id) : findActiveSeason(db);
}

async function findSeason(db: Executor, where: SQL) {
  const { rows } = await db.execute(
    sql`select ${seasons.id} as id, ${seasons.name} as name from ${seasons}
        where ${where} order by ${desc(seasons.startDate)} limit 1`,
  );
  const row = rows[0] as SeasonSummary | undefined;
  return row ? { id: Number(row.id), name: row.name } : null;
}
