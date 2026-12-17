import { MAX_ID } from "@/lib/id";

/** Hasil membaca satu query parameter: nilai, atau pesan galat untuk respons 400. */
export type ParamResult<T> = { value: T } | { error: string };

type IntOptions = { label: string; min?: number; max?: number };

/** Bilangan bulat opsional dari query string; null bila parameter tidak ada. */
export function readOptionalInt(
  params: URLSearchParams,
  name: string,
  { label, min = 1, max = MAX_ID }: IntOptions,
): ParamResult<number | null> {
  const raw = params.get(name);
  if (raw === null) return { value: null };
  const value = Number(raw);
  if (!/^\d+$/.test(raw) || value < min || value > max) {
    return {
      error:
        max === MAX_ID
          ? `Parameter ${name} harus berupa ${label}.`
          : `Parameter ${name} harus berupa ${label} antara ${min} dan ${max}.`,
    };
  }
  return { value };
}

export const badRequest = (error: string) =>
  Response.json({ error }, { status: 400 });
