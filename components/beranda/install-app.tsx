"use client";

import Image from "next/image";
import { useEffect, useState, useSyncExternalStore } from "react";

import { installStore } from "@/lib/install-prompt";

type Platform = "unknown" | "standalone" | "ios" | "other";

/** Dibaca setelah tampil, karena server tidak tahu jenis HP pengunjung. */
function detectPlatform(): Platform {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "standalone";
  // iPadOS terbaru mengaku sebagai Mac, tetapi punya layar sentuh.
  const ios =
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return ios ? "ios" : "other";
}

const DISMISS_KEY = "pasang-aplikasi-ditutup";

/**
 * Ajakan memasang situs di layar utama. Di Android dan Chrome tombolnya
 * membuka dialog pasang dari browser. iPhone tidak punya dialog itu, jadi
 * tombolnya menampilkan langkah lewat menu Bagikan di Safari. Tidak tampil
 * bila situs sudah dibuka sebagai aplikasi atau browser tidak mendukungnya.
 */
export function InstallApp() {
  const { prompt, installed } = useSyncExternalStore(
    installStore.subscribe,
    installStore.get,
    installStore.getServer,
  );
  const [platform, setPlatform] = useState<Platform>("unknown");
  const [dismissed, setDismissed] = useState(true);
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    // Setelah hidrasi: jenis perangkat dan pilihan "Nanti saja" ada di browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatform(detectPlatform());
    setDismissed(localStorage.getItem(DISMISS_KEY) === "1");
  }, []);

  if (installed) {
    return (
      <Wrapper>
        <p role="status" className="font-semibold text-navy">
          Aplikasi terpasang. Buka Bani Ismail FC dari layar utama HP.
        </p>
      </Wrapper>
    );
  }

  const canPrompt = prompt !== null;
  const isIos = platform === "ios";
  if (dismissed || platform === "standalone" || (!canPrompt && !isIos))
    return null;

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  }

  return (
    <Wrapper>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Image
          src="/logo.png"
          alt=""
          width={56}
          height={56}
          className="size-12 shrink-0"
        />
        <div className="min-w-0 flex-1 basis-56">
          <p className="font-display text-2xl leading-none font-bold text-navy uppercase italic">
            Pasang aplikasinya
          </p>
          <p className="mt-1 text-muted">
            Buka hasil, jadwal, dan klasemen langsung dari layar utama HP.
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <button
            type="button"
            aria-expanded={isIos && !canPrompt ? showSteps : undefined}
            aria-controls={isIos && !canPrompt ? "langkah-pasang" : undefined}
            onClick={() =>
              canPrompt ? installStore.install() : setShowSteps(!showSteps)
            }
            className="min-h-12 flex-1 -skew-x-6 rounded-[4px] bg-navy px-6 font-display text-lg font-bold text-white uppercase italic hover:bg-ink active:opacity-80 sm:flex-none"
          >
            <span className="inline-block skew-x-6">Pasang aplikasi</span>
          </button>
          <button
            type="button"
            onClick={dismiss}
            className="min-h-12 rounded-[4px] border-2 border-line px-4 font-semibold text-navy hover:border-navy active:opacity-80"
          >
            Nanti saja
          </button>
        </div>
      </div>
      {isIos && !canPrompt && showSteps ? (
        <ol
          id="langkah-pasang"
          className="mt-4 list-decimal space-y-1 border-t border-line pt-4 pl-6"
        >
          <li>Buka situs ini di Safari.</li>
          <li>
            Tekan tombol <strong>Bagikan</strong> (kotak dengan panah ke atas).
          </li>
          <li>
            Pilih <strong>Tambahkan ke Layar Utama</strong>, lalu{" "}
            <strong>Tambah</strong>.
          </li>
        </ol>
      ) : null}
    </Wrapper>
  );
}

function Wrapper({ children }: { children: React.ReactNode }) {
  return (
    <section
      aria-label="Pasang aplikasi"
      className="mx-auto max-w-6xl px-4 pt-6 sm:px-6"
    >
      <div className="border-2 border-navy p-4 sm:p-5">{children}</div>
    </section>
  );
}
