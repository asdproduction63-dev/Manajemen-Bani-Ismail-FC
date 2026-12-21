import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import { readJsonObject } from "@/lib/api/form-body";
import { BILLS_TAG, SERIES_TAG, STANDINGS_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import {
  approveSignup,
  rejectSignup,
  unapproveSignup,
} from "@/lib/db/mutations/waitlist";
import { parseId } from "@/lib/id";

type Context = RouteContext<"/api/admin/series/[id]/daftar-tunggu">;

const fail = (status: number, error: string) =>
  Response.json({ error }, { status });

/**
 * POST /api/admin/series/<id>/daftar-tunggu →
 * { action: "setujui", userId, teamId } (teamId "cadangan" untuk cadangan),
 * { action: "batal", userId } kembali menunggu, { action: "tolak", userId }.
 */
export async function POST(request: Request, { params }: Context) {
  return withAdmin(
    "POST /api/admin/series/[id]/daftar-tunggu",
    async ({ userId: adminId }) => {
      const seriesId = parseId((await params).id);
      if (!seriesId) return fail(404, "Info series tidak ditemukan.");
      const body = await readJsonObject(request);
      if ("response" in body) return body.response;
      const { action, userId, teamId } = body.data;
      if (typeof userId !== "string" || !userId)
        return fail(422, "Pendaftar tidak dikenali.");
      const db = getDb();
      const gone = () =>
        fail(
          404,
          "Pendaftar ini sudah tidak ada di daftar. Muat ulang halaman.",
        );

      if (action === "batal") {
        if (!(await unapproveSignup(db, seriesId, userId))) return gone();
      } else if (action === "tolak") {
        if (!(await rejectSignup(db, seriesId, userId))) return gone();
      } else if (action === "setujui") {
        const team =
          teamId === "cadangan" ? null : parseId(String(teamId ?? ""));
        if (teamId !== "cadangan" && !team)
          return fail(422, "Pilih tim atau cadangan dulu.");
        const outcome = await approveSignup(
          db,
          { seriesId, userId, teamId: team },
          adminId,
        );
        if (!outcome.ok) {
          switch (outcome.reason) {
            case "signup_not_found":
              return gone();
            case "team_not_found":
              return fail(404, "Tim tidak ditemukan.");
            case "reserve_has_team":
              return fail(
                422,
                "Pemain ini sudah punya tim liga, jadi masukkan ke timnya, bukan cadangan.",
              );
            case "window_closed":
              return fail(
                409,
                "Pemain ini dari tim lain dan bursa transfer sedang tutup karena series berjalan.",
              );
            case "squad_full":
              return fail(
                409,
                `Tim itu sudah berisi ${outcome.limit} pemain aktif, batas musim ini. Nonaktifkan pemain lain dulu atau pilih tim lain.`,
              );
          }
        }
        if (outcome.createdPlayer || outcome.transferred)
          revalidateTag(STANDINGS_TAG, { expire: 0 });
      } else {
        return fail(422, "Aksi tidak dikenali.");
      }
      revalidateTag(SERIES_TAG, { expire: 0 });
      // Pendaftar yang ditolak keluar dari tagihan HTM series.
      if (action === "tolak") revalidateTag(BILLS_TAG, { expire: 0 });
      return Response.json({ ok: true });
    },
  );
}
