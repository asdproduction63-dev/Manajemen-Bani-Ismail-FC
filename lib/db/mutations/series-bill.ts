import { sql } from "drizzle-orm";

import type { Executor } from "@/lib/db/queries/executor";
import { findActiveSeason } from "@/lib/db/queries/seasons";
import { bills, billShares, players, seriesInfo, users } from "@/lib/db/schema";

// Tagihan HTM satu series. Pendaftar series otomatis menjadi peserta dengan
// nominal HTM pemain; hanya admin yang menandai lunas lewat panel patungan.
// Total tagihan selalu sama dengan jumlah nominal pesertanya.

type SeriesFee = {
  title: string;
  play_date: string;
  season_id: number | null;
  fee_player: number | string | null;
};

async function findSeriesFee(tx: Executor, seriesId: number) {
  const { rows } = await tx.execute(sql`
    select ${seriesInfo.title} as title, ${seriesInfo.playDate}::text as play_date,
      ${seriesInfo.seasonId} as season_id, ${seriesInfo.feePlayer} as fee_player
    from ${seriesInfo} where ${seriesInfo.id} = ${seriesId}
  `);
  return rows[0] as SeriesFee | undefined;
}

/** Pemain milik akun; akun tanpa pemain dibuatkan pemain umum dengan namanya. */
async function ensurePlayer(
  tx: Executor,
  userId: string,
): Promise<number | null> {
  const { rows } = await tx.execute(sql`
    select ${users.name} as name, ${users.playerId} as player_id
    from ${users} where ${users.id} = ${userId} for update
  `);
  const user = rows[0] as
    { name: string; player_id: number | null } | undefined;
  if (!user) return null;
  if (user.player_id !== null) return Number(user.player_id);
  const inserted = await tx.execute(sql`
    insert into ${players} (name) values (${user.name}) returning id
  `);
  const id = Number((inserted.rows[0] as { id: number }).id);
  await tx.execute(sql`
    update ${users} set player_id = ${id}, updated_at = now() where id = ${userId}
  `);
  return id;
}

async function lockSeriesBill(tx: Executor, seriesId: number) {
  const { rows } = await tx.execute(sql`
    select ${bills.id} as id, ${bills.status} as status from ${bills}
    where ${bills.seriesId} = ${seriesId} for update
  `);
  const row = rows[0] as { id: number; status: string } | undefined;
  return row ? { id: Number(row.id), status: row.status } : null;
}

/** Total disamakan dengan jumlah peserta; tagihan tanpa peserta dihapus. */
async function syncTotal(tx: Executor, billId: number) {
  const { rows } = await tx.execute(sql`
    select coalesce(sum(${billShares.amount}), 0)::int as total
    from ${billShares} where ${billShares.billId} = ${billId}
  `);
  const total = Number((rows[0] as { total: number }).total);
  await tx.execute(
    total > 0
      ? sql`update ${bills} set total_amount = ${total}, updated_at = now() where ${bills.id} = ${billId}`
      : sql`delete from ${bills} where ${bills.id} = ${billId}`,
  );
}

/**
 * Masukkan pendaftar ke tagihan HTM series. Dilewati bila HTM pemain belum
 * diisi, belum ada musim, atau admin sudah menutup tagihannya.
 */
export async function addToSeriesBill(
  tx: Executor,
  seriesId: number,
  userId: string,
): Promise<void> {
  const series = await findSeriesFee(tx, seriesId);
  const fee = series?.fee_player == null ? 0 : Number(series.fee_player);
  if (!series || fee <= 0) return;
  const seasonId =
    series.season_id !== null
      ? Number(series.season_id)
      : ((await findActiveSeason(tx))?.id ?? null);
  if (seasonId === null) return;

  const playerId = await ensurePlayer(tx, userId);
  if (playerId === null) return;

  await tx.execute(sql`
    insert into ${bills}
      (season_id, series_id, title, description, total_amount, split_method, due_date)
    values (${seasonId}, ${seriesId}, ${`HTM ${series.title}`},
      ${"Otomatis dari daftar ikut series. Lunas ditandai oleh admin."},
      ${fee}, 'per_player', ${series.play_date})
    on conflict (series_id) do nothing
  `);
  const bill = await lockSeriesBill(tx, seriesId);
  if (!bill || bill.status !== "open") return;
  await tx.execute(sql`
    insert into ${billShares} (bill_id, player_id, amount)
    values (${bill.id}, ${playerId}, ${fee})
    on conflict (bill_id, player_id) do nothing
  `);
  await syncTotal(tx, bill.id);
}

/** Keluarkan pemain akun dari tagihan HTM series, kecuali ia sudah bayar. */
export async function removeFromSeriesBill(
  tx: Executor,
  seriesId: number,
  userId: string,
): Promise<void> {
  const bill = await lockSeriesBill(tx, seriesId);
  if (!bill || bill.status !== "open") return;
  await tx.execute(sql`
    delete from ${billShares}
    where ${billShares.billId} = ${bill.id} and ${billShares.status} = 'unpaid'
      and ${billShares.playerId} =
        (select ${users.playerId} from ${users} where ${users.id} = ${userId})
  `);
  await syncTotal(tx, bill.id);
}
