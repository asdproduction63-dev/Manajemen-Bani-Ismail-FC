/** Alasan simpanan gagal; `errors` menempel pada isian dengan nama yang sama. */
export type SaveFailure = {
  error: string;
  errors?: Record<string, string>;
  /** Sesi tidak ada atau sudah habis, jadi admin perlu masuk lagi. */
  needsLogin?: boolean;
};
/** null berarti tersimpan. */
export type SaveResult = SaveFailure | null;

type ApiResult<T> = { ok: true; data: T } | { ok: false; failure: SaveFailure };

/** Memanggil API admin dari browser. Tidak pernah melempar galat. */
export async function sendAdmin<T>(
  method: "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: object,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`/api/admin/${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (response.status === 204) return { ok: true, data: undefined as T };
    if (response.status === 401) {
      return {
        ok: false,
        failure: {
          error: "Belum tersimpan karena sesi masuk tidak ditemukan.",
          needsLogin: true,
        },
      };
    }
    const payload = await response.json();
    if (response.ok) return { ok: true, data: payload as T };
    return {
      ok: false,
      failure: { error: payload.error, errors: payload.errors },
    };
  } catch {
    return {
      ok: false,
      failure: {
        error:
          "Tidak ada jawaban dari server. Periksa internet, lalu coba lagi.",
      },
    };
  }
}
