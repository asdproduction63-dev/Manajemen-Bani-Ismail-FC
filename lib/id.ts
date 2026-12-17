/** Batas kolom integer Postgres; angka di atasnya membuat query gagal. */
export const MAX_ID = 2_147_483_647;

/** id dari URL atau form; selain bilangan bulat positif yang muat di database menjadi null. */
export function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return value > 0 && value <= MAX_ID ? value : null;
}
