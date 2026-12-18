"use client";

import { Field } from "@/components/admin/field";
import { SaveActions } from "@/components/admin/save-actions";
import { useAdminForm } from "@/components/admin/use-admin-form";
import type { SaveResult } from "@/lib/admin-api";
import {
  parseTeamForm,
  toTeamFormValues,
  type TeamFormValues,
} from "@/lib/team-form";
import type { Team } from "@/lib/types";

export function TeamForm({
  team,
  others,
  onSave,
  onCancel,
}: {
  /** null untuk tim baru. */
  team: Team | null;
  others: Team[];
  onSave: (values: TeamFormValues) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  const initial = toTeamFormValues(team);
  const { errors, formProps, actionProps } = useAdminForm({
    initial,
    parse: (values) => parseTeamForm(values, others),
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
        {team ? `Ubah ${team.name}` : "Tim baru"}
      </h2>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_8rem]">
        <Field name="name" label="Nama tim" error={errors.name}>
          {(props) => (
            <input
              {...props}
              autoFocus
              type="text"
              defaultValue={initial.name}
            />
          )}
        </Field>
        <Field
          name="shortName"
          label="Nama singkat"
          hint="Tampil di layar HP."
          error={errors.shortName}
        >
          {(props) => (
            <input {...props} type="text" defaultValue={initial.shortName} />
          )}
        </Field>
        <Field name="color" label="Warna seragam" error={errors.color}>
          {(props) => (
            <input {...props} type="color" defaultValue={initial.color} />
          )}
        </Field>
      </div>
      <SaveActions
        {...actionProps}
        label={team ? "Simpan perubahan" : "Tambah tim"}
      />
    </form>
  );
}
