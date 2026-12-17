import { parseRupiah, rupiahError, toRupiahInput } from "@/lib/rupiah";
import type { AdminBill, BillShare, Player, Team } from "@/lib/types";

export const SHARE_NOTES_MAX = 200;

/** Tim atau pemain yang bisa dipilih sebagai peserta tagihan. */
export type Participant = {
  key: string;
  name: string;
  /** Keterangan pembeda, mis. tim asal pemain. */
  detail: string | null;
  team: Team | null;
  playerId: number | null;
};

const participantKey = (item: {
  team: Team | null;
  playerId: number | null;
}) =>
  item.playerId !== null ? `pemain-${item.playerId}` : `tim-${item.team?.id}`;

/**
 * Pilihan peserta menurut cara membagi. Peserta lama yang sudah tidak aktif
 * tetap ikut, supaya catatan bayarnya tidak hilang.
 */
export function listParticipants(
  bill: AdminBill,
  teams: Team[],
  players: Player[],
): Participant[] {
  const available: Participant[] =
    bill.splitMethod === "per_team"
      ? teams.map((team) => ({
          key: participantKey({ team, playerId: null }),
          name: team.name,
          detail: null,
          team,
          playerId: null,
        }))
      : players.map((player) => ({
          key: `pemain-${player.id}`,
          name: player.name,
          detail: player.team.name,
          team: null,
          playerId: player.id,
        }));
  const known = new Set(available.map(({ key }) => key));
  const former = bill.shares
    .map((share) => ({
      key: participantKey(share),
      name: share.name,
      detail: null,
      team: share.team,
      playerId: share.playerId,
    }))
    .filter(({ key }) => !known.has(key));
  return [...available, ...former];
}

/** Bagi rata dalam rupiah penuh; sisa pembagian dibebankan ke peserta teratas. */
export function splitEvenly(total: number, count: number): number[] {
  if (count === 0) return [];
  const base = Math.floor(total / count);
  const rest = total - base * count;
  return Array.from({ length: count }, (_, index) =>
    index < rest ? base + 1 : base,
  );
}

/** Nominal yang ditulis admin per key peserta; peserta yang tidak dipilih tidak ada. */
export type ShareDraft = Record<string, string>;

export const toShareDraft = (bill: AdminBill): ShareDraft =>
  Object.fromEntries(
    bill.shares.map((share) => [
      participantKey(share),
      toRupiahInput(share.amount),
    ]),
  );

/** Share yang sudah dibayar, per key. Nominalnya tidak boleh berubah. */
export const paidShares = (bill: AdminBill) =>
  new Map(
    bill.shares
      .filter((share) => share.status === "paid")
      .map((share) => [participantKey(share), share]),
  );

/** Membagi rata sisa tagihan ke peserta terpilih yang belum bayar. */
export function distribute(
  bill: AdminBill,
  participants: Participant[],
  draft: ShareDraft,
): ShareDraft {
  const paid = paidShares(bill);
  const open = participants.filter(({ key }) => key in draft && !paid.has(key));
  const paidTotal = [...paid.values()].reduce(
    (sum, { amount }) => sum + amount,
    0,
  );
  const amounts = splitEvenly(
    Math.max(0, bill.totalAmount - paidTotal),
    open.length,
  );
  return {
    ...draft,
    ...Object.fromEntries(
      open.map(({ key }, index) => [key, toRupiahInput(amounts[index])]),
    ),
  };
}

/** Jumlah nominal yang terbaca; yang belum sah dihitung nol. */
export const draftTotal = (draft: ShareDraft) =>
  Object.values(draft).reduce((sum, text) => sum + (parseRupiah(text) ?? 0), 0);

export function parseShares(
  bill: AdminBill,
  participants: Participant[],
  draft: ShareDraft,
):
  | { ok: true; data: BillShare[] }
  | { ok: false; errors: Record<string, string> } {
  const selected = participants.filter(({ key }) => key in draft);
  if (selected.length === 0)
    return { ok: false, errors: { peserta: "Pilih minimal satu peserta." } };

  const errors: Record<string, string> = {};
  for (const { key } of selected) {
    const error = rupiahError(draft[key], "nominal");
    if (error) errors[key] = error;
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const existing = new Map(
    bill.shares.map((share) => [participantKey(share), share]),
  );
  return {
    ok: true,
    data: selected.map(({ key, name, team, playerId }, index) => {
      const old = existing.get(key);
      if (old?.status === "paid") return old;
      return {
        // Id sementara negatif; id asli diberikan database saat disimpan.
        id: old?.id ?? -(index + 1),
        name,
        team,
        playerId,
        amount: parseRupiah(draft[key])!,
        status: "unpaid" as const,
        paidAt: null,
        notes: old?.notes ?? null,
      };
    }),
  };
}
