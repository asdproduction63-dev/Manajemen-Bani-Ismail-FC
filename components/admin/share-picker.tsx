"use client";

import { useRef, useState, type FormEvent } from "react";

import { SaveActions } from "@/components/admin/save-actions";
import { secondaryButton } from "@/components/admin/styles";
import { focusFirstInvalid } from "@/components/admin/use-admin-form";
import { useSave } from "@/components/admin/use-save";
import { TeamColor } from "@/components/team-label";
import type { SaveResult } from "@/lib/admin-api";
import {
  distribute,
  draftTotal,
  paidShares,
  parseShares,
  toShareDraft,
  type Participant,
  type ShareDraft,
} from "@/lib/bill-shares";
import { formatRupiah } from "@/lib/format";
import type { AdminBill } from "@/lib/types";

export function SharePicker({
  bill,
  participants,
  onSave,
  onCancel,
}: {
  bill: AdminBill;
  participants: Participant[];
  onSave: (draft: ShareDraft) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState<ShareDraft>(() => toShareDraft(bill));
  /** Pembagian rata berjalan otomatis sampai admin mengubah nominal sendiri. */
  const [isEven, setIsEven] = useState(bill.shares.length === 0);
  const [isChecked, setIsChecked] = useState(false);
  const [question, setQuestion] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const { isSaving, failure, run, clear } = useSave();

  const paid = paidShares(bill);
  const result = parseShares(bill, participants, draft);
  const errors: Record<string, string> =
    isChecked && !result.ok ? result.errors : (failure?.errors ?? {});
  const sum = draftTotal(draft);
  const difference = bill.totalAmount - sum;
  const differenceText =
    difference === 0
      ? "Pas dengan total biaya."
      : `${difference > 0 ? "Kurang" : "Lebih"} ${formatRupiah(Math.abs(difference))} dari total biaya ${formatRupiah(bill.totalAmount)}.`;
  const unit = bill.splitMethod === "per_team" ? "tim" : "pemain";

  function update(next: ShareDraft, even: boolean) {
    clear();
    setQuestion(null);
    setIsEven(even);
    setDraft(even ? distribute(bill, participants, next) : next);
  }

  function toggle(key: string) {
    const next = { ...draft };
    if (key in next) delete next[key];
    else next[key] = "";
    update(next, isEven);
  }

  async function save(form: HTMLFormElement) {
    setQuestion(null);
    const saved = await run(() => onSave(draft));
    if (saved?.errors) focusFirstInvalid(form, saved.errors);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSaving) return;
    if (!result.ok) {
      setIsChecked(true);
      focusFirstInvalid(event.currentTarget, result.errors);
    } else if (difference !== 0) {
      setQuestion(`${differenceText} Tetap simpan?`);
    } else {
      save(event.currentTarget);
    }
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={onSubmit}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || isSaving) return;
        if (question) setQuestion(null);
        else onCancel();
      }}
      aria-labelledby="judul-form"
      className="border-y-2 border-navy py-6"
    >
      <h2
        id="judul-form"
        tabIndex={-1}
        className="font-display text-3xl leading-none font-bold break-words text-navy"
      >
        Peserta {bill.title}
      </h2>
      <p className="mt-2 text-muted">
        Total biaya {formatRupiah(bill.totalAmount)}
      </p>

      {participants.length === 0 ? (
        <>
          <p className="mt-5 font-semibold">
            Belum ada {unit} yang bisa dipilih.
          </p>
          <button
            type="button"
            autoFocus
            onClick={onCancel}
            className={`${secondaryButton} mt-4`}
          >
            Kembali
          </button>
        </>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              autoFocus
              name="peserta"
              aria-describedby={errors.peserta ? "galat-peserta" : undefined}
              onClick={() =>
                update(
                  Object.fromEntries(
                    participants.map(({ key }) => [key, draft[key] ?? ""]),
                  ),
                  isEven,
                )
              }
              className={secondaryButton}
            >
              Pilih semua
            </button>
            <button
              type="button"
              onClick={() => update(draft, true)}
              className={secondaryButton}
            >
              Bagi rata
            </button>
          </div>
          {errors.peserta ? (
            <p id="galat-peserta" className="mt-2 font-semibold text-navy">
              Perlu diperbaiki: {errors.peserta}
            </p>
          ) : null}
          <ul className="mt-4 border-t-2 border-navy">
            {participants.map(({ key, name, detail, team }) => {
              const isSelected = key in draft;
              const isPaid = paid.has(key);
              return (
                <li
                  key={key}
                  className="grid min-h-16 grid-cols-[minmax(0,1fr)_9rem] items-center gap-4 border-b border-line py-2"
                >
                  <label
                    className={`flex min-h-11 items-center gap-3 ${isPaid ? "cursor-not-allowed" : "cursor-pointer"}`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      disabled={isPaid}
                      onChange={() => toggle(key)}
                      className="size-6 shrink-0 accent-navy"
                    />
                    <TeamColor color={team?.color ?? null} />
                    <span className="min-w-0 font-semibold break-words">
                      {name}
                      {detail || isPaid ? (
                        <span className="block text-sm font-normal text-muted">
                          {isPaid ? "Sudah bayar, tidak bisa diubah" : detail}
                        </span>
                      ) : null}
                    </span>
                  </label>
                  {isSelected ? (
                    <input
                      name={key}
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      aria-label={`Nominal ${name} dalam rupiah`}
                      aria-invalid={errors[key] ? true : undefined}
                      aria-describedby={
                        errors[key] ? `galat-${key}` : undefined
                      }
                      value={draft[key]}
                      readOnly={isPaid}
                      onChange={(event) =>
                        update({ ...draft, [key]: event.target.value }, false)
                      }
                      className="min-h-11 w-full rounded-[4px] border-2 border-muted bg-white px-3 text-right text-base tabular-nums hover:border-navy read-only:border-line read-only:text-muted aria-invalid:border-navy aria-invalid:bg-tint"
                    />
                  ) : (
                    <span className="text-right text-sm text-muted">
                      Tidak ikut
                    </span>
                  )}
                  {errors[key] ? (
                    <p
                      id={`galat-${key}`}
                      className="col-span-2 text-sm font-semibold text-navy"
                    >
                      Perlu diperbaiki: {errors[key]}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
          <p aria-live="polite" className="mt-4">
            <strong className="block font-display text-2xl font-bold text-navy tabular-nums">
              {formatRupiah(sum)} dari {Object.keys(draft).length} {unit}
            </strong>
            {differenceText}
          </p>
          <SaveActions
            label="Simpan peserta"
            question={question}
            isSaving={isSaving}
            failure={failure}
            onConfirm={() => save(formRef.current!)}
            onBack={() => setQuestion(null)}
            onCancel={onCancel}
          />
        </>
      )}
    </form>
  );
}
