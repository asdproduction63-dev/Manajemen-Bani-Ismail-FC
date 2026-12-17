"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";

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
 * dikonfirmasi. Escape mundur satu langkah.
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
  onSave: (data: D) => void;
  onCancel: () => void;
}) {
  /** null sebelum percobaan simpan pertama, supaya tidak menegur terlalu dini. */
  const [errors, setErrors] = useState<Errors<V> | null>(null);

  const [pending, setPending] = useState<{ question: string; data: D } | null>(
    null,
  );

  // Isian yang tidak dipasang di form memakai nilai awalnya.
  function check(form: HTMLFormElement) {
    const data = new FormData(form);
    return parse(
      Object.fromEntries(
        Object.entries(initial).map(([key, fallback]) => [
          key,
          String(data.get(key) ?? fallback),
        ]),
      ) as V,
    );
  }

  return {
    errors: errors ?? ({} as Errors<V>),
    confirmProps: {
      question: pending?.question ?? null,
      onConfirm: () => {
        if (pending) onSave(pending.data);
      },
      onBack: () => setPending(null),
      onCancel,
    },
    formProps: {
      noValidate: true,
      onSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const result = check(event.currentTarget);
        if (result.ok) {
          const question = confirm?.(result.data) ?? null;
          if (question) setPending({ question, data: result.data });
          else onSave(result.data);
          return;
        }
        setErrors(result.errors);
        focusFirstInvalid(event.currentTarget, result.errors);
      },
      onChange(event: FormEvent<HTMLFormElement>) {
        setPending(null);
        if (!errors) return;
        const result = check(event.currentTarget);
        setErrors(result.ok ? {} : result.errors);
      },
      onKeyDown(event: KeyboardEvent<HTMLFormElement>) {
        if (event.key !== "Escape") return;
        if (pending) setPending(null);
        else onCancel();
      },
    },
  };
}
