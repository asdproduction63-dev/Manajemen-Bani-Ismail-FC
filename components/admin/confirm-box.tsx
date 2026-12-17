"use client";

import { primaryButton, secondaryButton } from "@/components/admin/styles";

/** Pertanyaan sebelum aksi berisiko. Pilihan yang aman menerima fokus. */
export function ConfirmBox({
  question,
  backLabel,
  confirmLabel,
  onBack,
  onConfirm,
}: {
  question: string;
  backLabel: string;
  confirmLabel: string;
  onBack: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="group"
      aria-label={question}
      className="mt-4 flex flex-wrap gap-3 bg-tint p-4"
    >
      <p className="w-full font-semibold">{question}</p>
      <button
        type="button"
        autoFocus
        onClick={onBack}
        className={secondaryButton}
      >
        {backLabel}
      </button>
      <button type="button" onClick={onConfirm} className={primaryButton}>
        {confirmLabel}
      </button>
    </div>
  );
}
