/** Nama host tanpa penanda pooler, jadi alamat pooled dan langsung dianggap sama. */
const endpoint = (url: string) =>
  new URL(url).hostname.toLowerCase().replace("-pooler.", ".");

/** Alasan seeder harus menolak jalan; null bila tujuannya aman. */
export function seedTargetProblem(
  target: string | undefined,
  protectedUrls: (string | undefined)[],
): string | null {
  if (!target) {
    return "SEED_DATABASE_URL belum diisi. Isi dengan alamat branch Neon untuk uji coba.";
  }
  const known = protectedUrls.filter((url) => url !== undefined && url !== "");
  if (known.length === 0) {
    return "DATABASE_URL tidak ditemukan, jadi tidak bisa memastikan tujuannya bukan database utama.";
  }
  try {
    if (known.some((url) => endpoint(url!) === endpoint(target))) {
      return "SEED_DATABASE_URL menunjuk database utama. Data contoh tidak boleh masuk ke sana.";
    }
  } catch {
    return "Alamat database tidak valid.";
  }
  return null;
}
