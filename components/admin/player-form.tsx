"use client";

import { Field } from "@/components/admin/field";
import { SaveActions } from "@/components/admin/save-actions";
import { useAdminForm } from "@/components/admin/use-admin-form";
import type { SaveResult } from "@/lib/admin-api";
import {
  JERSEY_MAX,
  parsePlayerForm,
  toPlayerFormValues,
  type PlayerFormValues,
} from "@/lib/player-form";
import type { SquadPlayer, Team } from "@/lib/types";

export function PlayerForm({
  team,
  player,
  teammates,
  onSave,
  onCancel,
}: {
  /** Kosong untuk pemain umum tanpa tim liga. */
  team: Team | null;
  /** null untuk pemain baru. */
  player: SquadPlayer | null;
  teammates: SquadPlayer[];
  onSave: (values: PlayerFormValues) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  const initial = toPlayerFormValues(player);
  const { errors, formProps, actionProps } = useAdminForm({
    initial,
    parse: (values) =>
      parsePlayerForm(values, teammates, team ? "team" : "all"),
    onSave,
    onCancel,
  });

  return (
    <form
      {...formProps}
      aria-labelledby="judul-form-pemain"
      className="border-y-2 border-navy py-6"
    >
      <h3 id="judul-form-pemain" className="mb-5 title-section">
        {player
          ? `Ubah ${player.name}`
          : team
            ? `Pemain baru ${team.shortName}`
            : "Pemain baru"}
      </h3>
      <div className="grid gap-5 sm:grid-cols-[minmax(0,2fr)_8rem_minmax(0,1fr)]">
        <Field name="name" label="Nama pemain" error={errors.name}>
          {(props) => (
            <input
              {...props}
              autoFocus
              type="text"
              autoComplete="off"
              defaultValue={initial.name}
            />
          )}
        </Field>
        <Field
          name="jerseyNumber"
          label="No. punggung"
          hint="Boleh kosong."
          error={errors.jerseyNumber}
        >
          {(props) => (
            <input
              {...props}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={String(JERSEY_MAX).length}
              defaultValue={initial.jerseyNumber}
            />
          )}
        </Field>
        <Field
          name="status"
          label="Status"
          hint="Pemain nonaktif tidak bisa dipilih sebagai pencetak gol."
          error={errors.status}
        >
          {(props) => (
            <select {...props} defaultValue={initial.status}>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          )}
        </Field>
      </div>
      <SaveActions
        {...actionProps}
        label={player ? "Simpan perubahan" : "Tambah pemain"}
      />
    </form>
  );
}
