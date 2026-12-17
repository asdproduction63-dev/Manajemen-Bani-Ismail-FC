"use client";

import { useEffect, useRef } from "react";

import { ConfirmBox } from "@/components/admin/confirm-box";
import { primaryButton, secondaryButton } from "@/components/admin/styles";

/**
 * Tombol bawah form admin. Bila `question` terisi, simpanan ditahan sampai
 * admin menjawabnya.
 */
export function SaveActions({
  label,
  confirmLabel,
  question,
  onConfirm,
  onBack,
  onCancel,
}: {
  label: string;
  confirmLabel: string;
  question: string | null;
  onConfirm: () => void;
  onBack: () => void;
  onCancel: () => void;
}) {
  const submitRef = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);

  // Tombol konfirmasi yang tadi difokus hilang saat admin mundur.
  useEffect(() => {
    if (
      wasAsking.current &&
      !question &&
      document.activeElement === document.body
    )
      submitRef.current?.focus();
    wasAsking.current = question !== null;
  }, [question]);

  if (question) {
    return (
      <ConfirmBox
        question={question}
        backLabel="Periksa lagi"
        confirmLabel={confirmLabel}
        onBack={onBack}
        onConfirm={onConfirm}
      />
    );
  }
  return (
    <div className="mt-4 flex flex-wrap gap-3">
      <button ref={submitRef} type="submit" className={primaryButton}>
        {label}
      </button>
      <button type="button" onClick={onCancel} className={secondaryButton}>
        Batal
      </button>
    </div>
  );
}
