"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";

import { formatDate } from "@/lib/format";
import type { Post } from "@/lib/posts";

const SEEN_KEY = "postingan-terakhir-dilihat";

/**
 * Postingan panitia di beranda. Kartu membuka poster penuh dalam dialog.
 * Postingan terbaru muncul sendiri sekali per perangkat; setelah ditutup,
 * ia tidak muncul lagi sampai ada postingan baru.
 */
export function Posts({
  posts,
  title = "Postingan",
  autoOpen = true,
  className = "mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12",
}: {
  posts: Post[];
  title?: string;
  /** Popup sekali per perangkat; hanya di beranda supaya tidak muncul dua kali. */
  autoOpen?: boolean;
  className?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Post | null>(null);
  const latest = posts[0];
  const headingId = useId();
  const dialogTitleId = useId();

  useEffect(() => {
    if (!latest || !autoOpen) return;
    if (localStorage.getItem(SEEN_KEY) === latest.id) return;
    // Ditunda sedikit supaya halaman tampil dulu sebelum popup.
    const timer = window.setTimeout(() => setOpen(latest), 600);
    return () => window.clearTimeout(timer);
  }, [latest, autoOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  function close() {
    dialogRef.current?.close();
  }

  function onClose() {
    if (latest && autoOpen) localStorage.setItem(SEEN_KEY, latest.id);
    setOpen(null);
  }

  if (!latest) return null;

  return (
    <section aria-labelledby={headingId} className={className}>
      <h2 id={headingId} className="mb-4 title-section">
        {title}
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <li key={post.id}>
            <button
              type="button"
              onClick={() => setOpen(post)}
              className="flex w-full cursor-pointer items-stretch gap-4 border border-line bg-white text-left hover:border-navy active:bg-tint"
            >
              <Image
                src={post.src}
                alt=""
                width={post.width}
                height={post.height}
                sizes="112px"
                className="h-auto w-28 shrink-0 object-cover"
              />
              <span className="flex min-w-0 flex-col justify-center py-3 pr-4">
                <span className="font-display text-xl leading-tight font-bold text-navy">
                  {post.title}
                </span>
                <span className="mt-1 text-sm text-muted">
                  {formatDate(post.date)}
                </span>
                <span className="mt-2 text-sm font-semibold text-navy underline underline-offset-4">
                  Lihat poster
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={onClose}
        onClick={(event) => {
          // Klik di luar kartu menutup dialog.
          if (event.target === event.currentTarget) close();
        }}
        aria-labelledby={dialogTitleId}
        className="m-auto max-h-[92dvh] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto bg-white p-0 backdrop:bg-navy/80"
      >
        {open ? (
          <div className="p-4 sm:p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm text-muted">
                  Postingan panitia, {formatDate(open.date)}
                </p>
                <h2
                  id={dialogTitleId}
                  className="font-display text-2xl leading-tight font-bold text-navy"
                >
                  {open.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={close}
                autoFocus
                className="inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center border-2 border-navy font-semibold text-navy hover:bg-tint active:bg-line"
              >
                Tutup
              </button>
            </div>
            <Image
              src={open.src}
              alt={`Poster ${open.title}. Isinya tertulis di bawah gambar.`}
              width={open.width}
              height={open.height}
              sizes="(min-width: 576px) 512px, 100vw"
              className="mt-4 h-auto w-full"
            />
            <details className="mt-4">
              <summary className="min-h-11 cursor-pointer py-2 font-semibold text-navy">
                Baca isi poster dalam teks
              </summary>
              <ul className="mt-1 space-y-1 pl-5 [&_li]:list-disc">
                {open.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </details>
          </div>
        ) : null}
      </dialog>
    </section>
  );
}
