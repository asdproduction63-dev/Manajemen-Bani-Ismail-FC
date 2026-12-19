import { readFormBody } from "@/lib/api/form-body";
import { parseSeriesForm, SERIES_FIELDS } from "@/lib/series-form";

/** Isian info series; jam dalam WIB (`05:45`). */
export const readSeriesBody = (request: Request) =>
  readFormBody(request, {
    fields: SERIES_FIELDS,
    numeric: ["feePlayer", "feeKeeper"],
    parse: parseSeriesForm,
  });

export const dateTaken = () =>
  Response.json(
    {
      error: "Ada isian yang perlu diperbaiki.",
      errors: { playDate: "Tanggal ini sudah punya info series." },
    },
    { status: 422 },
  );
