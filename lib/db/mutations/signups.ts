import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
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

/** Daftar ikut series sampai jam mulai sewa lapangan. Daftar dua kali tidak menggandakan. */
export async function joinSeries(
  db: Executor,
  seriesId: number,
  userId: string,
  now = new Date(),
): Promise<JoinOutcome> {
  const series = await findTimes(db, seriesId);
  if (!series) return "not_found";
  if (now >= new Date(series.start_at)) return "closed";
  await db.execute(sql`
    insert into ${seriesSignups} (series_id, user_id) values (${seriesId}, ${userId})
    on conflict (series_id, user_id) do nothing
  `);
  return "joined";
}

export type LeaveOutcome = "left" | "not_found" | "locked";

/** Tarik nama, hanya sebelum batas Sabtu 07.00 WIB. */
export async function leaveSeries(
  db: Executor,
  seriesId: number,
  userId: string,
  now = new Date(),
): Promise<LeaveOutcome> {
  const series = await findTimes(db, seriesId);
  if (!series) return "not_found";
  if (now >= new Date(withdrawDeadline(String(series.play_date).slice(0, 10))))
    return "locked";
  await db.execute(sql`
    delete from ${seriesSignups}
    where series_id = ${seriesId} and user_id = ${userId}
  `);
  return "left";
}
