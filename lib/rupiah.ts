/** Batas atas satu nominal: menangkap nol yang kelebihan dan muat di kolom integer. */
export const MAX_RUPIAH = 1_000_000_000;

/**
 * Membaca nominal rupiah penuh: "150000", "150.000", atau "Rp 150.000".
 * Titik hanya diterima sebagai pemisah ribuan. Selain itu null.
 */
export function parseRupiah(text: string): number | null {
  const clean = text.trim().replace(/^rp\.?\s*/i, "");
  if (!/^(\d+|\d{1,3}(\.\d{3})+)$/.test(clean)) return null;
  const amount = Number(clean.replaceAll(".", ""));
  return Number.isSafeInteger(amount) ? amount : null;
}

/** Pesan galat untuk satu isian nominal, atau null bila sah. */
export function rupiahError(text: string, label: string): string | null {
  if (!text.trim()) return `Isi ${label}.`;
  const amount = parseRupiah(text);
  if (amount === null) return "Tulis angka rupiah tanpa koma, mis. 150.000.";
  if (amount === 0) return "Nominal harus lebih dari nol.";
  if (amount > MAX_RUPIAH)
    return "Nominal terlalu besar. Periksa jumlah nolnya.";
  return null;
}

/** 150000 menjadi "150.000", untuk nilai awal isian. */
export const toRupiahInput = (amount: number) =>
  new Intl.NumberFormat("id-ID").format(amount);
