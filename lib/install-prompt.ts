// Menangkap tawaran pasang aplikasi dari browser (Chrome, Edge, Samsung
// Internet). Peristiwanya bisa datang sebelum halaman selesai dimuat, jadi
// pendengarnya dipasang saat modul ini dimuat, bukan saat komponen tampil.
// Modul ini juga diimpor menu bawah supaya aktif di semua halaman.

/** Peristiwa `beforeinstallprompt`; belum ada di tipe DOM bawaan. */
export type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type InstallState = {
  /** Tawaran dari browser, siap dipakai tombol Pasang. */
  prompt: InstallPromptEvent | null;
  /** Aplikasi baru saja dipasang dari halaman ini. */
  installed: boolean;
};

let state: InstallState = { prompt: null, installed: false };
const listeners = new Set<() => void>();

function set(next: InstallState) {
  state = next;
  for (const listener of listeners) listener();
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    // Tahan pita bawaan browser; tombol di beranda yang menawarkannya.
    event.preventDefault();
    set({ ...state, prompt: event as InstallPromptEvent });
  });
  window.addEventListener("appinstalled", () =>
    set({ prompt: null, installed: true }),
  );
}

// Satu objek tetap, supaya React tidak menganggap nilainya berubah tiap render.
const SERVER_STATE: InstallState = { prompt: null, installed: false };

export const installStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  get: () => state,
  /** Di server belum ada tawaran apa pun. */
  getServer: (): InstallState => SERVER_STATE,
  /** Tawaran hanya bisa dipakai sekali. */
  async install() {
    const { prompt } = state;
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    set({ prompt: null, installed: outcome === "accepted" });
  },
};
