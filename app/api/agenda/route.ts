import { connection, type NextRequest } from "next/server";

import { AGENDA_FILTER_OPTIONS } from "@/lib/agenda-filter";
import { badRequest } from "@/lib/api/params";
import { getAgenda } from "@/lib/data/agenda";
import { todayInJakarta } from "@/lib/format";

const KINDS = AGENDA_FILTER_OPTIONS.flatMap(({ kind }) => kind ?? []);

/**
 * GET /api/agenda               → laga, tenggat tagihan, dan kegiatan mulai hari ini
 * GET /api/agenda?jenis=<jenis> → pertandingan, tagihan, atau kegiatan saja
 */
export async function GET(request: NextRequest) {
  // Jangan dirender saat build: datanya ada di database, bukan di kode.
  await connection();

  const raw = request.nextUrl.searchParams.get("jenis");
  const kind = KINDS.find((value) => value === raw);
  if (raw && !kind) {
    return badRequest(
      `Parameter jenis harus salah satu dari: ${KINDS.join(", ")}.`,
    );
  }

  try {
    const entries = await getAgenda(todayInJakarta());
    return Response.json({
      entries: kind ? entries.filter((entry) => entry.kind === kind) : entries,
    });
  } catch (error) {
    console.error("GET /api/agenda gagal", error);
    return Response.json(
      { error: "Agenda sedang tidak bisa dimuat." },
      { status: 500 },
    );
  }
}
