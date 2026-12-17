import { CATEGORY_LABEL } from "@/lib/agenda";
import type { AgendaCategory, AgendaItem } from "@/lib/types";

export const TITLE_MAX = 100;
export const LOCATION_MAX = 120;
export const DESCRIPTION_MAX = 500;

export type AgendaFormField =
  "title" | "category" | "startAt" | "endAt" | "location" | "description";
export type AgendaFormValues = Record<AgendaFormField, string>;
export type AgendaFormErrors = Partial<Record<AgendaFormField, string>>;

const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Isi input datetime-local selalu dibaca sebagai WIB, apa pun zona perangkat admin. */
function toIso(local: string): string | null {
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

export function toFormValues(item: AgendaItem | null): AgendaFormValues {
  return {
    title: item?.title ?? "",
    category: item?.category ?? "training",
    startAt: item ? toLocalInput(item.startAt) : "",
    endAt: item?.endAt ? toLocalInput(item.endAt) : "",
    location: item?.location ?? "",
    description: item?.description ?? "",
  };
}

export type AgendaFormResult =
  | { ok: true; data: Omit<AgendaItem, "id"> }
  | { ok: false; errors: AgendaFormErrors };

export function parseAgendaForm(values: AgendaFormValues): AgendaFormResult {
  const errors: AgendaFormErrors = {};
  const title = values.title.trim();
  const location = values.location.trim();
  const description = values.description.trim();
  const startAt = toIso(values.startAt);
  const endAt = values.endAt ? toIso(values.endAt) : null;

  if (!title) errors.title = "Isi judul kegiatan.";
  else if (title.length > TITLE_MAX)
    errors.title = `Judul paling panjang ${TITLE_MAX} huruf.`;

  if (!Object.hasOwn(CATEGORY_LABEL, values.category))
    errors.category = "Pilih jenis kegiatan.";

  if (!startAt) errors.startAt = "Isi tanggal dan jam mulai.";

  if (values.endAt && !endAt)
    errors.endAt = "Lengkapi tanggal dan jam selesai, atau kosongkan.";
  else if (startAt && endAt && Date.parse(endAt) <= Date.parse(startAt))
    errors.endAt = "Waktu selesai harus setelah waktu mulai.";

  if (location.length > LOCATION_MAX)
    errors.location = `Lokasi paling panjang ${LOCATION_MAX} huruf.`;
  if (description.length > DESCRIPTION_MAX)
    errors.description = `Keterangan paling panjang ${DESCRIPTION_MAX} huruf.`;

  if (!startAt || Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      title,
      category: values.category as AgendaCategory,
      startAt,
      endAt,
      location: location || null,
      description: description || null,
    },
  };
}
