"use client";

import { useState, useSyncExternalStore } from "react";

import { SITE_NAME } from "@/lib/site";

const noop = () => () => {};
const readOrigin = () => window.location.origin;
const serverOrigin = () => "";

const TEXT = `Klasemen, jadwal, dan hasil ${SITE_NAME}`;

const linkClass =
  "inline-flex min-h-11 items-center gap-2 border border-white/40 px-4 font-semibold text-white hover:border-white hover:bg-white/10 active:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60";

/**
 * Bagikan alamat situs. Di HP tombolnya membuka menu bagikan bawaan; di
 * komputer yang tidak punya menu itu, alamatnya disalin. Tautan WhatsApp
 * selalu ada karena grup pemain memakai WhatsApp.
 */
export function ShareSite() {
  const origin = useSyncExternalStore(noop, readOrigin, serverOrigin);
  const [message, setMessage] = useState("");
  const url = origin ? `${origin}/` : "";

  async function share() {
    if (!url) return;
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: SITE_NAME, text: TEXT, url });
        setMessage("");
      } catch (error) {
        // Menutup menu bagikan bukan kesalahan.
        if ((error as DOMException).name !== "AbortError")
          setMessage("Gagal membuka menu bagikan. Salin alamat di bawah.");
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link disalin. Tempel di grup atau chat.");
    } catch {
      setMessage(`Salin alamat ini: ${url}`);
    }
  }

  return (
    <div>
      <p className="font-display text-lg font-semibold text-white uppercase italic">
        Ajak teman lihat hasil
      </p>
      <div className="mt-2 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={share}
          disabled={!url}
          className={`${linkClass} cursor-pointer`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="square"
            className="size-5"
          >
            <path d="M12 3v12M7 8l5-5 5 5M5 13v8h14v-8" />
          </svg>
          Bagikan link web
        </button>
        {url ? (
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${TEXT}: ${url}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            Kirim lewat WhatsApp
          </a>
        ) : null}
      </div>
      <p aria-live="polite" className="mt-2 min-h-6 text-sm break-all">
        {message}
      </p>
    </div>
  );
}
