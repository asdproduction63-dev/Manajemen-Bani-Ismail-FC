import { withAdmin } from "@/lib/api/admin";
import { readJsonObject } from "@/lib/api/form-body";
import { getDb } from "@/lib/db";
import { resetMemberPassword } from "@/lib/db/mutations/accounts";
import { PASSWORD_MIN } from "@/lib/member-form";

type Context = RouteContext<"/api/admin/akun/[id]/sandi">;

/** PUT /api/admin/akun/<id>/sandi → ganti kata sandi akun pemain, sesi lamanya keluar. */
export async function PUT(request: Request, { params }: Context) {
  return withAdmin("PUT /api/admin/akun/[id]/sandi", async () => {
    const { id } = await params;
    const body = await readJsonObject(request);
    if ("response" in body) return body.response;
    const password =
      typeof body.data.password === "string" ? body.data.password : "";
    if (password.length < PASSWORD_MIN || password.length > 128)
      return Response.json(
        {
          error: "Ada isian yang perlu diperbaiki.",
          errors: {
            password: `Kata sandi ${PASSWORD_MIN} sampai 128 karakter.`,
          },
        },
        { status: 422 },
      );
    const outcome = await resetMemberPassword(getDb(), id, password);
    if (outcome === "not_found")
      return Response.json({ error: "Akun tidak ditemukan." }, { status: 404 });
    if (outcome === "not_member")
      return Response.json(
        { error: "Kata sandi admin diganti lewat perintah admin:buat." },
        { status: 409 },
      );
    return Response.json({ ok: true });
  });
}
