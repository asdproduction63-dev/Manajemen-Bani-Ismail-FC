import "server-only";

import { createAuth } from "@/lib/auth/config";
import { getDb } from "@/lib/db";

let instance: ReturnType<typeof createAuth> | undefined;

/** Dibuat saat pertama dipakai, supaya build tidak butuh rahasia maupun database. */
export function getAuth() {
  instance ??= createAuth(getDb(), process.env);
  return instance;
}
