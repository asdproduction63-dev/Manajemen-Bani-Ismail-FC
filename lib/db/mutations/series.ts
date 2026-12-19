import { eq, sql } from "drizzle-orm";

import type { Database, Executor } from "@/lib/db/queries/executor";
import { findSeries, seriesColumns, toSeries } from "@/lib/db/queries/series";
import { players, seriesInfo, seriesLineup } from "@/lib/db/schema";
import type { SeriesInfo } from "@/lib/series";
import type { LineupInput, SeriesInput } from "@/lib/series-form";

type Row = Parameters<typeof toSeries>[0];

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" &&
  error !== null &&
  ((error as { code?: string }).code === "23505" ||
    (error as { cause?: { code?: string } }).cause?.code === "23505");

/** "date_taken" bila tanggal itu sudah punya info series. */
export async function insertSeries(
  db: Executor,
  input: SeriesInput,
  {
    createdBy,
    seasonId,
  }: { createdBy: string | null; seasonId: number | null },
): Promise<SeriesInfo | "date_taken"> {
  try {
    const { rows } = await db.execute(sql`
      insert into ${seriesInfo} (season_id, play_date, title, start_at, end_at,
        venue, venue_address, venue_lat, venue_lng, maps_url, fee_player, fee_keeper, contact_name, contact_whatsapp,
        payment_info, notes, created_by)
      values (${seasonId}, ${input.playDate}, ${input.title}, ${input.startAt},
        ${input.endAt}, ${input.venue}, ${input.venueAddress},
        ${input.venuePoint?.lat ?? null}, ${input.venuePoint?.lng ?? null}, ${input.mapsUrl}, ${input.feePlayer},
        ${input.feeKeeper}, ${input.contactName}, ${input.contactWhatsapp},
        ${input.paymentInfo}, ${input.notes}, ${createdBy})
      returning ${seriesColumns}
    `);
    return toSeries(rows[0] as Row);
  } catch (error) {
    if (isUniqueViolation(error)) return "date_taken";
    throw error;
  }
}

/** null bila tidak ada; "date_taken" bila tanggal barunya sudah dipakai. */
export async function updateSeries(
  db: Executor,
  id: number,
  input: SeriesInput,
): Promise<SeriesInfo | null | "date_taken"> {
  try {
    const { rows } = await db.execute(sql`
      update ${seriesInfo}
      set play_date = ${input.playDate}, title = ${input.title},
        start_at = ${input.startAt}, end_at = ${input.endAt},
        venue = ${input.venue}, venue_address = ${input.venueAddress},
        venue_lat = ${input.venuePoint?.lat ?? null},
        venue_lng = ${input.venuePoint?.lng ?? null}, maps_url = ${input.mapsUrl},
        fee_player = ${input.feePlayer}, fee_keeper = ${input.feeKeeper},
        contact_name = ${input.contactName},
        contact_whatsapp = ${input.contactWhatsapp},
        payment_info = ${input.paymentInfo}, notes = ${input.notes},
        updated_at = now()
      where ${eq(seriesInfo.id, id)}
      returning ${seriesInfo.id}
    `);
    if (rows.length === 0) return null;
  } catch (error) {
    if (isUniqueViolation(error)) return "date_taken";
    throw error;
  }
  return findSeries(db, id);
}

export async function deleteSeries(db: Executor, id: number): Promise<boolean> {
  const { rows } = await db.execute(
    sql`delete from ${seriesInfo} where ${eq(seriesInfo.id, id)} returning ${seriesInfo.id}`,
  );
  return rows.length > 0;
}

export type LineupOutcome =
  | { ok: true; series: SeriesInfo }
  | { ok: false; reason: "series_not_found" | "player_not_found" }
  | { ok: false; reason: "two_captains"; teamId: number };

/**
 * Ganti seluruh susunan series. Tim tiap pemain diambil dari timnya saat
 * disimpan, jadi susunan mengikuti hasil bursa transfer.
 */
export async function replaceLineup(
  db: Database,
  seriesId: number,
  input: LineupInput,
): Promise<LineupOutcome> {
  const outcome = await db.transaction(async (tx) => {
    const found = await tx.execute(
      sql`select ${seriesInfo.id} from ${seriesInfo} where ${eq(seriesInfo.id, seriesId)} for update`,
    );
    if (found.rows.length === 0)
      return { ok: false as const, reason: "series_not_found" as const };

    // Pemain tanpa tim liga masuk susunan sebagai cadangan (tim kosong).
    const teamOf = new Map<number, number | null>();
    if (input.players.length > 0) {
      const { rows } = await tx.execute(sql`
        select ${players.id} as id, ${players.teamId} as team_id from ${players}
        where ${players.id} in (${sql.join(
          input.players.map(({ playerId }) => sql`${playerId}`),
          sql`, `,
        )})
      `);
      for (const row of rows as { id: number; team_id: number | null }[])
        teamOf.set(
          Number(row.id),
          row.team_id === null ? null : Number(row.team_id),
        );
      if (teamOf.size !== input.players.length)
        return { ok: false as const, reason: "player_not_found" as const };
    }

    const leaders = new Set<number>();
    for (const entry of input.players) {
      const teamId = teamOf.get(entry.playerId);
      if (entry.role === "player" || teamId == null) continue;
      if (leaders.has(teamId))
        return { ok: false as const, reason: "two_captains" as const, teamId };
      leaders.add(teamId);
    }

    await tx.execute(
      sql`delete from ${seriesLineup} where ${eq(seriesLineup.seriesId, seriesId)}`,
    );
    for (const entry of input.players) {
      await tx.execute(sql`
        insert into ${seriesLineup} (series_id, team_id, player_id, role, is_keeper)
        values (${seriesId}, ${teamOf.get(entry.playerId) ?? null}, ${entry.playerId},
          ${entry.role}, ${entry.isKeeper})
      `);
    }
    for (const name of input.reserves) {
      await tx.execute(sql`
        insert into ${seriesLineup} (series_id, guest_name) values (${seriesId}, ${name})
      `);
    }
    await tx.execute(
      sql`update ${seriesInfo} set updated_at = now() where ${eq(seriesInfo.id, seriesId)}`,
    );
    return { ok: true as const };
  });
  if (!outcome.ok) return outcome;
  return { ok: true, series: (await findSeries(db, seriesId))! };
}
