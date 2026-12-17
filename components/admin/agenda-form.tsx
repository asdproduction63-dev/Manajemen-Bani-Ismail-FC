"use client";

import { Field } from "@/components/admin/field";
import { primaryButton, secondaryButton } from "@/components/admin/styles";
import { useAdminForm } from "@/components/admin/use-admin-form";
import { CATEGORY_LABEL } from "@/lib/agenda";
import { parseAgendaForm, toFormValues } from "@/lib/agenda-form";
import type { AgendaItem } from "@/lib/types";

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
  const initial = toFormValues(item);
  const { errors, formProps } = useAdminForm({
    initial,
    parse: parseAgendaForm,
    onSave,
    onCancel,
  });

  return (
    <form
      {...formProps}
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
        <button type="submit" className={primaryButton}>
          {item ? "Simpan perubahan" : "Tambah kegiatan"}
        </button>
        <button type="button" onClick={onCancel} className={secondaryButton}>
          Batal
        </button>
      </div>
    </form>
  );
}
