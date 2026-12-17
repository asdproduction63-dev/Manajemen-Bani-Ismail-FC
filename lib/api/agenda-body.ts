import { parseAgendaForm, type AgendaFormField } from "@/lib/agenda-form";
import { readFormBody } from "@/lib/api/form-body";

const FIELDS: AgendaFormField[] = [
  "title",
  "category",
  "startAt",
  "endAt",
  "location",
  "description",
];

/** Isian kegiatan; waktunya dalam WIB (`2026-12-19T06:00`). */
export const readAgendaBody = (request: Request) =>
  readFormBody(request, { fields: FIELDS, parse: parseAgendaForm });
