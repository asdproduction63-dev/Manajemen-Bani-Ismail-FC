import { CATEGORY_LABEL } from "@/lib/agenda";
import { toIso, toLocalInput } from "@/lib/local-time";
import type { AgendaCategory, AgendaItem } from "@/lib/types";

export const TITLE_MAX = 100;
export const LOCATION_MAX = 120;
export const DESCRIPTION_MAX = 500;

export type AgendaFormField =
  "title" | "category" | "startAt" | "endAt" | "location" | "description";
export type AgendaFormValues = Record<AgendaFormField, string>;
export type AgendaFormErrors = Partial<Record<AgendaFormField, string>>;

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
