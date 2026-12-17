const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Isi input datetime-local selalu dibaca sebagai WIB, apa pun zona perangkat admin. */
export function toIso(local: string): string | null {
  if (!LOCAL_DATE_TIME.test(local)) return null;
  const iso = `${local}:00+07:00`;
  const time = Date.parse(iso);
  // Tanggal seperti 31 Februari digeser oleh Date, jadi hasilnya dibandingkan lagi.
  return !Number.isNaN(time) && toLocalInput(iso) === local ? iso : null;
}

/** Waktu ISO menjadi isi input datetime-local dalam WIB. */
export function toLocalInput(iso: string): string {
  const wib = new Date(Date.parse(iso) + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 16);
}
