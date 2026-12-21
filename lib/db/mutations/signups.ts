import { sql } from "drizzle-orm";

import type { Database, Executor } from "@/lib/db/queries/executor";
import {
  addToSeriesBill,
  removeFromSeriesBill,
} from "@/lib/db/mutations/series-bill";
import { seriesInfo, seriesSignups } from "@/lib/db/schema";
import { withdrawDeadline } from "@/lib/series";

type SeriesTimes = { start_at: Date | string; play_date: string };

async function findTimes(db: Executor, seriesId: number) {
  const { rows } = await db.execute(sql`
    select ${seriesInfo.startAt} as start_at, ${seriesInfo.playDate}::text as play_date
    from ${seriesInfo} where ${seriesInfo.id} = ${seriesId}
  `);
  return rows[0] as SeriesTimes | undefined;
}

export type JoinOutcome = "joined" | "not_found" | "closed";

/**
 * Daftar ikut series sampai jam mulai sewa lapangan, sekaligus masuk tagihan
 * HTM series itu. Daftar dua kali tidak menggandakan.
 */
export async function joinSeries(
  db: Database,
  seriesId: number,
  userId: string,
  now = new Date(),
): Promise<JoinOutcome> {
  const series = await findTimes(db, seriesId);
  if (!series) return "not_found";
  if (now >= new Date(series.start_at)) return "closed";
  await db.transaction(async (tx) => {
    await tx.execute(sql`
      insert into ${seriesSignups} (series_id, user_id) values (${seriesId}, ${userId})
      on conflict (series_id, user_id) do nothing
    `);
    await addToSeriesBill(tx, seriesId, userId);
  });
  return "joined";
}

export type LeaveOutcome = "left" | "not_found" | "locked";

/** Tarik nama, hanya sebelum batas Sabtu 07.00 WIB. HTM yang belum dibayar ikut hilang. */
export async function leaveSeries(
  db: Database,
  seriesId: number,
  userId: string,
  now = new Date(),
): Promise<LeaveOutcome> {
  const series = await findTimes(db, seriesId);
  if (!series) return "not_found";
  if (now >= new Date(withdrawDeadline(String(series.play_date).slice(0, 10))))
    return "locked";
  await db.transaction(async (tx) => {
    await tx.execute(sql`
      delete from ${seriesSignups}
      where series_id = ${seriesId} and user_id = ${userId}
    `);
    await removeFromSeriesBill(tx, seriesId, userId);
  });
  return "left";
}
