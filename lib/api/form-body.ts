import { badRequest } from "@/lib/api/params";

/** 422 dengan pesan per isian, bentuknya sama dengan galat form admin. */
export const unprocessable = (errors: object) =>
  Response.json(
    { error: "Ada isian yang perlu diperbaiki.", errors },
    { status: 422 },
  );

/** Membaca badan JSON berupa objek, atau respons galatnya. */
export async function readJsonObject(
  request: Request,
): Promise<{ data: Record<string, unknown> } | { response: Response }> {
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
  return { data: body as Record<string, unknown> };
}

/**
 * Membaca badan JSON dengan isian yang sama seperti form admin, lalu
 * memeriksanya dengan `parse` milik form itu. Nilai yang bukan teks dianggap
 * kosong, kecuali angka pada isian di `numeric`. `body` berisi badan aslinya,
 * untuk isian yang bukan teks seperti daftar.
 */
export async function readFormBody<K extends string, D>(
  request: Request,
  {
    fields,
    numeric = [],
    parse,
  }: {
    fields: readonly K[];
    numeric?: readonly K[];
    parse: (
      values: Record<K, string>,
    ) =>
      | { ok: true; data: D }
      | { ok: false; errors: object }
      | Promise<{ ok: true; data: D } | { ok: false; errors: object }>;
  },
): Promise<
  { data: D; body: Record<string, unknown> } | { response: Response }
> {
  const body = await readJsonObject(request);
  if ("response" in body) return body;
  const source = body.data;
  const values = Object.fromEntries(
    fields.map((field) => {
      const value = source[field];
      if (typeof value === "string") return [field, value];
      if (typeof value === "number" && numeric.includes(field))
        return [field, String(value)];
      return [field, ""];
    }),
  ) as Record<K, string>;

  const result = await parse(values);
  return result.ok
    ? { data: result.data, body: source }
    : { response: unprocessable(result.errors) };
}
