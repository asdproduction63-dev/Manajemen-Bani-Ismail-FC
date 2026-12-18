"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";

import { useSave } from "@/components/admin/use-save";
import type { SaveResult } from "@/lib/admin-api";

type Errors<V> = Partial<Record<keyof V, string>>;
type ParseResult<V, D> =
  { ok: true; data: D } | { ok: false; errors: Errors<V> };

/** Fokus ke isian pertama yang salah, mengikuti urutan di layar. */
export function focusFirstInvalid(form: HTMLFormElement, errors: object) {
  for (const control of form.elements) {
    const name = control.getAttribute("name");
    if (name && name in errors) {
      (control as HTMLElement).focus();
      return;
    }
  }
}

/**
 * Perilaku bersama form admin: diperiksa saat disimpan, lalu pesan galat
 * mengikuti isian sampai semuanya benar. Simpanan berisiko ditahan sampai
 * dikonfirmasi. Isian tetap ada bila server menolak. Escape mundur satu langkah.
 */
export function useAdminForm<V extends Record<string, string>, D>({
  initial,
  parse,
  confirm,
  onSave,
  onCancel,
}: {
  initial: V;
  parse: (values: V) => ParseResult<V, D>;
  /** Pertanyaan sebelum menyimpan, atau null bila boleh langsung disimpan. */
  confirm?: (data: D) => string | null;
  /** Menerima isian mentah, bentuk yang juga diperiksa ulang oleh server. */
  onSave: (values: V) => Promise<SaveResult>;
  onCancel: () => void;
}) {
  /** null sebelum percobaan simpan pertama, supaya tidak menegur terlalu dini. */
  const [errors, setErrors] = useState<Errors<V> | null>(null);
  const [pending, setPending] = useState<{
    question: string;
    values: V;
    form: HTMLFormElement;
  } | null>(null);
  const { isSaving, failure, run, clear } = useSave();

  // Isian yang tidak dipasang di form memakai nilai awalnya.
  function read(form: HTMLFormElement) {
    const data = new FormData(form);
    return Object.fromEntries(
      Object.entries(initial).map(([key, fallback]) => [
        key,
        String(data.get(key) ?? fallback),
      ]),
    ) as V;
  }

  async function save(values: V, form: HTMLFormElement) {
    setPending(null);
    const result = await run(() => onSave(values));
    if (!result?.errors) return;
    setErrors(result.errors as Errors<V>);
    focusFirstInvalid(form, result.errors);
  }

  return {
    errors: errors ?? ({} as Errors<V>),
    actionProps: {
      question: pending?.question ?? null,
      isSaving,
      failure,
      onConfirm: () => {
        if (pending) save(pending.values, pending.form);
      },
      onBack: () => setPending(null),
      onCancel,
    },
    formProps: {
      noValidate: true,
      onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (isSaving) return;
        const form = event.currentTarget;
        const values = read(form);
        const result = parse(values);
        if (result.ok) {
          const question = confirm?.(result.data) ?? null;
          if (question) setPending({ question, values, form });
          else save(values, form);
          return;
        }
        clear();
        setErrors(result.errors);
        focusFirstInvalid(form, result.errors);
      },
      onChange(event: FormEvent<HTMLFormElement>) {
        setPending(null);
        if (!errors) return;
        const result = parse(read(event.currentTarget));
        setErrors(result.ok ? {} : result.errors);
      },
      onKeyDown(event: KeyboardEvent<HTMLFormElement>) {
        if (event.key !== "Escape" || isSaving) return;
        if (pending) setPending(null);
        else onCancel();
      },
    },
  };
}
