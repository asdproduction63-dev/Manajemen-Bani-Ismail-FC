"use server";

import { redirect } from "next/navigation";
import { updateTag } from "next/cache";

import { getMemberSession } from "@/lib/auth/member";
import { signOut } from "@/lib/auth/sign-in";
import { BILLS_TAG, SERIES_TAG } from "@/lib/cache-tags";
import { getDb } from "@/lib/db";
import { claimPlayer, saveHome } from "@/lib/db/mutations/members";
import { joinSeries, leaveSeries } from "@/lib/db/mutations/signups";
import { parseId } from "@/lib/id";
import { parseHome } from "@/lib/member-form";

export type ActionState = { error?: string; done?: string };

async function requireUser(): Promise<string> {
  const session = await getMemberSession();
  if (!session) redirect("/masuk");
  return session.userId;
}

const JOIN_ERRORS = {
  not_found: "Series ini sudah tidak ada. Muat ulang halaman.",
  closed: "Pendaftaran sudah tutup karena series sudah mulai.",
};
const LEAVE_ERRORS = {
  not_found: "Series ini sudah tidak ada. Muat ulang halaman.",
  locked:
    "Batas tarik nama (Sabtu 07.00 WIB) sudah lewat. Hubungi admin bila berhalangan.",
};

export async function ikutSeries(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUser();
  const seriesId = parseId(String(formData.get("seriesId") ?? ""));
  if (!seriesId) return { error: JOIN_ERRORS.not_found };
  const outcome = await joinSeries(getDb(), seriesId, userId);
  if (outcome !== "joined") return { error: JOIN_ERRORS[outcome] };
  updateTag(SERIES_TAG);
  updateTag(BILLS_TAG);
  return {
    done: "Namamu masuk daftar dan tagihan HTM di Patungan. Admin yang membagi tim.",
  };
}

export async function tarikNama(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUser();
  const seriesId = parseId(String(formData.get("seriesId") ?? ""));
  if (!seriesId) return { error: LEAVE_ERRORS.not_found };
  const outcome = await leaveSeries(getDb(), seriesId, userId);
  if (outcome !== "left") return { error: LEAVE_ERRORS[outcome] };
  updateTag(SERIES_TAG);
  updateTag(BILLS_TAG);
  return { done: "Namamu sudah ditarik dari daftar." };
}

export async function simpanRumah(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUser();
  const parsed = parseHome(String(formData.get("home") ?? ""));
  if (!parsed.ok) return { error: parsed.error };
  await saveHome(getDb(), userId, parsed.point);
  return {
    done: parsed.point ? "Titik rumah disimpan." : "Titik rumah dihapus.",
  };
}

export async function pilihPemain(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await requireUser();
  const raw = String(formData.get("playerId") ?? "");
  const playerId = raw ? parseId(raw) : null;
  if (raw && !playerId) return { error: "Pilih nama dari daftar." };
  const outcome = await claimPlayer(getDb(), userId, playerId);
  if (outcome === "player_taken")
    return {
      error: "Nama ini sudah dipakai akun lain. Hubungi admin bila itu kamu.",
    };
  if (outcome === "player_not_found")
    return { error: "Nama ini sudah tidak ada. Muat ulang halaman." };
  // Nama di daftar ikut series memakai nama pemain bila tersambung.
  updateTag(SERIES_TAG);
  return { done: "Nama pemain disimpan." };
}

export async function keluar() {
  await signOut();
  redirect("/masuk");
}
