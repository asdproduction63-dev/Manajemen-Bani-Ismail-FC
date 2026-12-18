import { connection } from "next/server";

import { withAdmin } from "@/lib/api/admin";

/** GET /api/admin/sesi → admin yang sedang masuk; 401 bila sesinya habis. */
export async function GET() {
  await connection();
  return withAdmin("GET /api/admin/sesi", async ({ username }) =>
    Response.json(
      { admin: { username } },
      { headers: { "Cache-Control": "no-store" } },
    ),
  );
}
