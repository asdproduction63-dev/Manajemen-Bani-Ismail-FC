import { badRequest } from "@/lib/api/params";
import {
  parseAgendaForm,
  type AgendaFormField,
  type AgendaFormValues,
} from "@/lib/agenda-form";
import type { AgendaItemInput } from "@/lib/db/mutations/agenda";

const FIELDS: AgendaFormField[] = [
  "title",
  "category",
  "startAt",
  "endAt",
  "location",
  "description",
];

/**
 * Isi JSON dengan field yang sama seperti form admin; waktunya dalam WIB
 * (`2026-12-19T06:00`). Mengembalikan data siap simpan atau respons galat.
 */
export async function readAgendaBody(
  request: Request,
): Promise<{ data: AgendaItemInput } | { response: Response }> {
  // Form lintas situs tidak bisa mengirim JSON tanpa izin CORS.
  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return {
      response: Response.json(
        { error: "Kirim data sebagai JSON." },
        { status: 415 },
      ),
    };
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { response: badRequest("Isi permintaan bukan JSON yang valid.") };
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return { response: badRequest("Isi permintaan harus berupa objek.") };
  }

  const source = body as Record<string, unknown>;
  const values = Object.fromEntries(
    FIELDS.map((field) => {
      const value = source[field];
      return [field, typeof value === "string" ? value : ""];
    }),
  ) as AgendaFormValues;

  const result = parseAgendaForm(values);
  return result.ok
    ? { data: result.data }
    : {
        response: Response.json(
          { error: "Ada isian yang perlu diperbaiki.", errors: result.errors },
          { status: 422 },
        ),
      };
}
