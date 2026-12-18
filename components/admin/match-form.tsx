"use client";

import { Field } from "@/components/admin/field";
import { SaveActions } from "@/components/admin/save-actions";
import { useAdminForm } from "@/components/admin/use-admin-form";
import type { SaveResult } from "@/lib/admin-api";
import {
  parseMatchForm,
  SCHEDULE_STATUS_LABEL,
  toMatchFormValues,
  type MatchFormValues,
} from "@/lib/match-form";
import type { AdminMatch, Match, Team } from "@/lib/types";

export function MatchForm({
  match,
  teams,
  others,
  onSave,
  onCancel,
}: {
  /** null untuk pertandingan baru. */
  match: AdminMatch | null;
  teams: Team[];
  others: Match[];
  onSave: (values: MatchFormValues) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  const initial = toMatchFormValues(match);
  const { errors, formProps, actionProps } = useAdminForm({
    initial,
    parse: (values) => parseMatchForm(values, teams, others),
    confirm: (data) =>
      match?.status === "scheduled" && data.status === "cancelled"
        ? `Batalkan ${match.homeTeam.name} lawan ${match.awayTeam.name}? Laga ini akan tampil sebagai batal di jadwal.`
        : null,
    onSave,
    onCancel,
  });

  const teamOptions = (
    <>
      <option value="">Pilih tim</option>
      {teams.map((team) => (
        <option key={team.id} value={team.id}>
          {team.name}
        </option>
      ))}
    </>
  );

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
        {match ? "Ubah jadwal" : "Pertandingan baru"}
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="homeTeamId" label="Tim kandang" error={errors.homeTeamId}>
          {(props) => (
            <select {...props} autoFocus defaultValue={initial.homeTeamId}>
              {teamOptions}
            </select>
          )}
        </Field>
        <Field name="awayTeamId" label="Tim tandang" error={errors.awayTeamId}>
          {(props) => (
            <select {...props} defaultValue={initial.awayTeamId}>
              {teamOptions}
            </select>
          )}
        </Field>
        <Field
          name="matchDate"
          label="Mulai"
          hint="Jam dalam WIB."
          error={errors.matchDate}
        >
          {(props) => (
            <input
              {...props}
              type="datetime-local"
              defaultValue={initial.matchDate}
            />
          )}
        </Field>
        <Field name="venue" label="Lokasi (boleh kosong)" error={errors.venue}>
          {(props) => (
            <input {...props} type="text" defaultValue={initial.venue} />
          )}
        </Field>
        {match ? (
          <Field name="status" label="Status" error={errors.status}>
            {(props) => (
              <select {...props} defaultValue={initial.status}>
                {Object.entries(SCHEDULE_STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            )}
          </Field>
        ) : null}
        <div className="sm:col-span-2">
          <Field
            name="notes"
            label="Catatan (boleh kosong)"
            hint="Tampil di halaman pertandingan."
            error={errors.notes}
          >
            {(props) => (
              <textarea {...props} rows={2} defaultValue={initial.notes} />
            )}
          </Field>
        </div>
      </div>
      <SaveActions
        {...actionProps}
        label={match ? "Simpan perubahan" : "Tambah pertandingan"}
        confirmLabel="Ya, batalkan laga"
      />
    </form>
  );
}
