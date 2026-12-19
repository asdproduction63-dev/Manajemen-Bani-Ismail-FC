import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { matches, players, seriesInfo, seriesLineup } from "@/lib/db/schema";
import type { LineupEntry, LineupRole, SeriesInfo } from "@/lib/series";

type SeriesRow = {
  id: number;
  play_date: string | Date;
  title: string;
  start_at: Date | string;
  end_at: Date | string | null;
  venue: string | null;
  venue_address: string | null;
  venue_lat: number | null;
  venue_lng: number | null;
  maps_url: string | null;
  fee_player: number | string | null;
  fee_keeper: number | string | null;
  contact_name: string | null;
  contact_whatsapp: string | null;
  payment_info: string | null;
  notes: string | null;
};

type LineupRow = {
  series_id: number;
  player_id: number | null;
  name: string;
  team_id: number | null;
  role: LineupRole;
  is_keeper: boolean;
};

export const seriesColumns = sql`
  ${seriesInfo.id} as id, ${seriesInfo.playDate}::text as play_date,
  ${seriesInfo.title} as title, ${seriesInfo.startAt} as start_at,
  ${seriesInfo.endAt} as end_at, ${seriesInfo.venue} as venue,
  ${seriesInfo.venueAddress} as venue_address, ${seriesInfo.venueLat} as venue_lat,
  ${seriesInfo.venueLng} as venue_lng,
  ${seriesInfo.mapsUrl} as maps_url, ${seriesInfo.feePlayer} as fee_player,
  ${seriesInfo.feeKeeper} as fee_keeper, ${seriesInfo.contactName} as contact_name,
  ${seriesInfo.contactWhatsapp} as contact_whatsapp,
  ${seriesInfo.paymentInfo} as payment_info, ${seriesInfo.notes} as notes`;

const amount = (value: number | string | null) =>
  value === null ? null : Number(value);

export function toSeries(
  row: SeriesRow,
  lineup: LineupEntry[] = [],
): SeriesInfo {
  return {
    id: Number(row.id),
    playDate: String(row.play_date).slice(0, 10),
    title: row.title,
    startAt: new Date(row.start_at).toISOString(),
    endAt: row.end_at === null ? null : new Date(row.end_at).toISOString(),
    venue: row.venue,
    venueAddress: row.venue_address,
    venuePoint:
      row.venue_lat === null || row.venue_lng === null
        ? null
        : { lat: Number(row.venue_lat), lng: Number(row.venue_lng) },
    mapsUrl: row.maps_url,
    feePlayer: amount(row.fee_player),
    feeKeeper: amount(row.fee_keeper),
    contactName: row.contact_name,
    contactWhatsapp: row.contact_whatsapp,
    paymentInfo: row.payment_info,
    notes: row.notes,
    lineup,
  };
}

async function queryLineups(
  db: Executor,
  seriesIds: number[],
): Promise<Map<number, LineupEntry[]>> {
  const byId = new Map<number, LineupEntry[]>();
  if (seriesIds.length === 0) return byId;
  const { rows } = await db.execute(sql`
    select l.series_id, l.player_id, coalesce(p.name, l.guest_name) as name,
      l.team_id, l.role, l.is_keeper
    from ${seriesLineup} l
    left join ${players} p on p.id = l.player_id
    where l.series_id in (${sql.join(
      seriesIds.map((id) => sql`${id}`),
      sql`, `,
    )})
    order by l.id
  `);
  for (const row of rows as LineupRow[]) {
    const id = Number(row.series_id);
    const list = byId.get(id) ?? [];
    list.push({
      playerId: row.player_id === null ? null : Number(row.player_id),
      name: row.name,
      teamId: row.team_id === null ? null : Number(row.team_id),
      role: row.role,
      isKeeper: Boolean(row.is_keeper),
    });
    byId.set(id, list);
  }
  return byId;
}

async function withLineups(db: Executor, rows: SeriesRow[]) {
  const lineups = await queryLineups(
    db,
    rows.map((row) => Number(row.id)),
  );
  return rows.map((row) => toSeries(row, lineups.get(Number(row.id)) ?? []));
}

/** Semua info series, terbaru lebih dulu. */
export async function querySeriesList(db: Executor): Promise<SeriesInfo[]> {
  const { rows } = await db.execute(sql`
    select ${seriesColumns} from ${seriesInfo}
    order by ${seriesInfo.playDate} desc
  `);
  return withLineups(db, rows as SeriesRow[]);
}

export async function findSeries(
  db: Executor,
  id: number,
): Promise<SeriesInfo | null> {
  const { rows } = await db.execute(sql`
    select ${seriesColumns} from ${seriesInfo} where ${seriesInfo.id} = ${id}
  `);
  const [series] = await withLineups(db, rows as SeriesRow[]);
  return series ?? null;
}

/**
 * Series terdekat mulai `today` (YYYY-MM-DD, WIB), beserta jam laga pertama
 * yang tidak dibatalkan di tanggal itu.
 */
export async function queryNextSeries(
  db: Executor,
  today: string,
): Promise<{ series: SeriesInfo; kickoffAt: string | null } | null> {
  const { rows } = await db.execute(sql`
    select ${seriesColumns} from ${seriesInfo}
    where ${seriesInfo.playDate} >= ${today}::date
    order by ${seriesInfo.playDate} asc
    limit 1
  `);
  const [series] = await withLineups(db, rows as SeriesRow[]);
  if (!series) return null;
  const kickoff = await db.execute(sql`
    select min(${matches.matchDate}) as kickoff from ${matches}
    where (${matches.matchDate} at time zone 'Asia/Jakarta')::date = ${series.playDate}::date
      and ${matches.status} <> 'cancelled'
  `);
  const value = (kickoff.rows[0] as { kickoff: Date | string | null })?.kickoff;
  return {
    series,
    kickoffAt: value ? new Date(value).toISOString() : null,
  };
}
