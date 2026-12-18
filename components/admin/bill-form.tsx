"use client";

import { BillScopeField } from "@/components/admin/bill-scope-field";
import { Field } from "@/components/admin/field";
import { SaveActions } from "@/components/admin/save-actions";
import { useAdminForm } from "@/components/admin/use-admin-form";
import type { SaveResult } from "@/lib/admin-api";
import {
  parseBillForm,
  SPLIT_METHOD_LABEL,
  toBillFormValues,
  type BillFormValues,
} from "@/lib/bill-form";
import type { AdminBill, Match } from "@/lib/types";

export function BillForm({
  bill,
  matches,
  onSave,
  onCancel,
}: {
  /** null untuk tagihan baru. */
  bill: AdminBill | null;
  matches: Match[];
  onSave: (values: BillFormValues) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  const initial = toBillFormValues(bill);
  const { errors, formProps, actionProps } = useAdminForm({
    initial,
    parse: (values) =>
      parseBillForm(
        values,
        matches.map(({ id }) => id),
      ),
    onSave,
    onCancel,
  });

  const isSplitLocked = bill !== null && bill.shares.length > 0;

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
        {bill ? "Ubah tagihan" : "Tagihan baru"}
      </h2>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field
            name="title"
            label="Judul"
            hint="Misalnya: Biaya lapangan pekan 1."
            error={errors.title}
          >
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
        <Field
          name="totalAmount"
          label="Total biaya (Rp)"
          hint="Misalnya: 750.000."
          error={errors.totalAmount}
        >
          {(props) => (
            <input
              {...props}
              type="text"
              inputMode="numeric"
              autoComplete="off"
              defaultValue={initial.totalAmount}
            />
          )}
        </Field>
        <Field
          name="splitMethod"
          label="Dibagi"
          hint={
            isSplitLocked
              ? "Tidak bisa diubah karena pesertanya sudah dipilih."
              : undefined
          }
          error={errors.splitMethod}
        >
          {(props) => (
            <select
              {...props}
              defaultValue={initial.splitMethod}
              disabled={isSplitLocked}
            >
              {Object.entries(SPLIT_METHOD_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field
          name="dueDate"
          label="Batas waktu (boleh kosong)"
          error={errors.dueDate}
        >
          {(props) => (
            <input {...props} type="date" defaultValue={initial.dueDate} />
          )}
        </Field>
        <BillScopeField
          matches={matches}
          initialScope={initial.scope}
          initialMatchId={initial.matchId}
          error={errors.matchId}
        />
        <div className="sm:col-span-2">
          <Field
            name="description"
            label="Keterangan (boleh kosong)"
            hint="Tampil di halaman Patungan."
            error={errors.description}
          >
            {(props) => (
              <textarea
                {...props}
                rows={2}
                defaultValue={initial.description}
              />
            )}
          </Field>
        </div>
      </div>
      <SaveActions
        {...actionProps}
        label={bill ? "Simpan perubahan" : "Buat tagihan"}
      />
    </form>
  );
}
