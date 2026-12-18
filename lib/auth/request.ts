import "server-only";

import { parseSetCookieHeader, toCookieOptions } from "better-auth/cookies";
import { cookies, headers } from "next/headers";

import { getAuth } from "@/lib/auth";

const FORWARDED_HEADERS = [
  "cookie",
  "host",
  "origin",
  "user-agent",
  "x-forwarded-for",
  "x-forwarded-host",
  "x-forwarded-proto",
];

/**
 * Memanggil Better Auth dari Server Action. Sengaja lewat `handler`, bukan
 * `auth.api`, karena pembatas percobaan dan pemeriksaan asal permintaan hanya
 * berjalan di `handler`.
 */
export async function postAuth(path: string, body: object): Promise<Response> {
  const incoming = await headers();
  const forwarded = new Headers({ "content-type": "application/json" });
  for (const name of FORWARDED_HEADERS) {
    const value = incoming.get(name);
    if (value) forwarded.set(name, value);
  }
  const protocol = incoming.get("x-forwarded-proto") ?? "http";
  return getAuth().handler(
    new Request(`${protocol}://${incoming.get("host")}/api/auth/${path}`, {
      method: "POST",
      headers: forwarded,
      body: JSON.stringify(body),
    }),
  );
}

/** Meneruskan kuki dari Better Auth ke browser. */
export async function applyAuthCookies(response: Response) {
  const jar = await cookies();
  const issued = parseSetCookieHeader(
    response.headers.getSetCookie().join(", "),
  );
  for (const [name, cookie] of issued)
    jar.set(name, cookie.value, toCookieOptions(cookie));
}
