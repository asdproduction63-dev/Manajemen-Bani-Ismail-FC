"use client";

import {
  useId,
  useRef,
  useState,
  type ComponentProps,
  type FormEvent,
} from "react";

import { CATEGORY_LABEL } from "@/lib/agenda";
import {
  parseAgendaForm,
  toFormValues,
  type AgendaFormErrors,
  type AgendaFormField,
  type AgendaFormValues,
} from "@/lib/agenda-form";
import type { AgendaItem } from "@/lib/types";

const controlClass =
  "min-h-11 w-full rounded-[4px] border-2 border-muted bg-white px-3 py-2 text-base text-ink hover:border-navy aria-invalid:border-navy aria-invalid:bg-tint";

function Field({
  name,
  label,
  hint,
  error,
  children,
}: {
  name: AgendaFormField;
  label: string;
  hint?: string;
  error?: string;
  children: (
    props: Pick<
      ComponentProps<"input">,
      "id" | "name" | "className" | "aria-invalid" | "aria-describedby"
    >,
  ) => React.ReactNode;
}) {
  const id = useId();
  const noteId = `${id}-catatan`;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block font-semibold">
        {label}
      </label>
      {children({
        id,
        name,
        className: controlClass,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": error || hint ? noteId : undefined,
      })}
      {error ? (
        <p id={noteId} className="mt-1 text-sm font-semibold text-navy">
          Perlu diperbaiki: {error}
        </p>
      ) : hint ? (
        <p id={noteId} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function AgendaForm({
  item,
  onSave,
  onCancel,
}: {
  /** null untuk kegiatan baru. */
  item: AgendaItem | null;
  onSave: (data: Omit<AgendaItem, "id">) => void;
  onCancel: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<AgendaFormErrors>({});
  const initial = toFormValues(item);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = Object.fromEntries(
      Object.keys(initial).map((key) => [key, String(data.get(key) ?? "")]),
    ) as AgendaFormValues;

    const result = parseAgendaForm(values);
    if (result.ok) {
      onSave(result.data);
      return;
    }
    setErrors(result.errors);
    const firstInvalid = Object.keys(initial).find(
      (key) => key in result.errors,
    );
    formRef.current
      ?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)
      ?.focus();
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={onSubmit}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
      }}
      aria-labelledby="judul-form"
      className="border-y-2 border-navy py-6"
    >
      <h2
        id="judul-form"
        className="mb-5 font-display text-3xl leading-none font-bold text-navy"
      >
        {item ? "Ubah kegiatan" : "Kegiatan baru"}
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field name="title" label="Judul" error={errors.title}>
            {(props) => (
              <input
                {...props}
                autoFocus
                type="text"
                defaultValue={initial.title}
              />
            )}
          </Field>
        </div>
        <Field name="category" label="Jenis" error={errors.category}>
          {(props) => (
            <select {...props} defaultValue={initial.category}>
              {Object.entries(CATEGORY_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          name="location"
          label="Lokasi (boleh kosong)"
          error={errors.location}
        >
          {(props) => (
            <input {...props} type="text" defaultValue={initial.location} />
          )}
        </Field>
        <Field
          name="startAt"
          label="Mulai"
          hint="Jam dalam WIB."
          error={errors.startAt}
        >
          {(props) => (
            <input
              {...props}
              type="datetime-local"
              defaultValue={initial.startAt}
            />
          )}
        </Field>
        <Field
          name="endAt"
          label="Selesai (boleh kosong)"
          hint="Jam dalam WIB."
          error={errors.endAt}
        >
          {(props) => (
            <input
              {...props}
              type="datetime-local"
              defaultValue={initial.endAt}
            />
          )}
        </Field>
        <div className="sm:col-span-2">
          <Field
            name="description"
            label="Keterangan (boleh kosong)"
            error={errors.description}
          >
            {(props) => (
              <textarea
                {...props}
                rows={3}
                defaultValue={initial.description}
              />
            )}
          </Field>
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="submit"
          className="min-h-11 rounded-[4px] border-2 border-navy bg-navy px-5 font-semibold text-white hover:bg-ink active:opacity-80"
        >
          {item ? "Simpan perubahan" : "Tambah kegiatan"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-11 rounded-[4px] border-2 border-navy bg-white px-5 font-semibold text-navy hover:bg-tint active:bg-line"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
