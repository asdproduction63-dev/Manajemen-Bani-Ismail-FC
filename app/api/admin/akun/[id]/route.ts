import { sql } from "drizzle-orm";
import { revalidateTag } from "next/cache";

import { withAdmin } from "@/lib/api/admin";
import { readJsonObject } from "@/lib/api/form-body";
import { SERIES_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { deleteMemberAccount } from "@/lib/db/mutations/accounts";
import { claimPlayer } from "@/lib/db/mutations/members";
import { parseId } from "@/lib/id";

type Context = RouteContext<"/api/admin/akun/[id]">;

const notFound = () =>
  Response.json({ error: "Akun tidak ditemukan." }, { status: 404 });

/** PUT /api/admin/akun/<id> → sambungkan akun ke pemain ({ playerId }, kosong melepas). */
export async function PUT(request: Request, { params }: Context) {
  return withAdmin("PUT /api/admin/akun/[id]", async () => {
    const { id } = await params;
    const body = await readJsonObject(request);
    if ("response" in body) return body.response;
    const raw = body.data.playerId;
    const playerId =
      raw === "" || raw === null || raw === undefined
        ? null
        : parseId(String(raw));
    if (raw !== "" && raw !== null && raw !== undefined && !playerId)
      return Response.json(
        {
          error: "Ada isian yang perlu diperbaiki.",
          errors: { playerId: "Pilih pemain dari daftar." },
        },
        { status: 422 },
      );
    const db = getDb();
    const exists = await db.execute(
      // Akun admin tidak diubah dari halaman ini.
      sql`select role from users where id = ${id}`,
    );
    const role = (exists.rows[0] as { role: string } | undefined)?.role;
    if (!role) return notFound();
    if (role !== "member")
      return Response.json(
        { error: "Akun admin tidak diubah dari halaman ini." },
        { status: 409 },
      );
    const outcome = await claimPlayer(db, id, playerId);
    if (outcome === "player_taken")
      return Response.json(
        {
          error: "Ada isian yang perlu diperbaiki.",
          errors: { playerId: "Pemain ini sudah tersambung ke akun lain." },
        },
        { status: 422 },
      );
    if (outcome === "player_not_found")
      return Response.json(
        { error: "Pemain tidak ditemukan. Muat ulang halaman." },
        { status: 404 },
      );
    revalidateTag(SERIES_TAG, { expire: 0 });
    return Response.json({ ok: true });
  });
}

/** DELETE /api/admin/akun/<id> → hapus akun pemain (pemainnya tetap ada). */
export async function DELETE(_request: Request, { params }: Context) {
  return withAdmin("DELETE /api/admin/akun/[id]", async () => {
    const { id } = await params;
    const outcome = await deleteMemberAccount(getDb(), id);
    if (outcome === "not_found") return notFound();
    if (outcome === "not_member")
      return Response.json(
        { error: "Akun admin tidak bisa dihapus dari halaman ini." },
        { status: 409 },
      );
    revalidateTag(SERIES_TAG, { expire: 0 });
    return new Response(null, { status: 204 });
  });
}
