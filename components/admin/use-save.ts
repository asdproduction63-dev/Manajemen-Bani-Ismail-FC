"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import type { SaveFailure, SaveResult } from "@/lib/admin-api";

/** Keadaan satu aksi simpan: sedang berjalan, atau alasan gagalnya. */
export function useSave() {
  const [isSaving, setIsSaving] = useState(false);
  const [failure, setFailure] = useState<SaveFailure | null>(null);

  async function run(action: () => Promise<SaveResult>): Promise<SaveResult> {
    setIsSaving(true);
    setFailure(null);
    const result = await action();
    setIsSaving(false);
    setFailure(result);
    return result;
  }

  return { isSaving, failure, run, clear: () => setFailure(null) };
}

/**
 * Data dari server yang langsung diperbarui begitu simpanan berhasil. `refresh`
 * mengambil ulang data server, sekaligus membuang halaman lain yang tersimpan
 * di browser supaya tidak menampilkan data lama.
 */
export function useServerData<T>(initial: T) {
  const router = useRouter();
  const [source, setSource] = useState(initial);
  const [data, setData] = useState(initial);
  if (source !== initial) {
    setSource(initial);
    setData(initial);
  }
  return { data, setData, refresh: () => router.refresh() };
}
