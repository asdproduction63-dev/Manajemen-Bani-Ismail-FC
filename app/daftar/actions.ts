"use server";

import { redirect } from "next/navigation";

import { signIn } from "@/lib/auth/sign-in";
import { getDb } from "@/lib/db";
import { createMemberAccount } from "@/lib/db/mutations/members";
import {
  parseSignUp,
  type SignUpErrors,
  type SignUpValues,
} from "@/lib/member-form";

export type SignUpState = {
  values: Omit<SignUpValues, "password" | "passwordAgain">;
  errors?: SignUpErrors;
  error?: string;
};

const REASONS = {
  username_taken: {
    username: "Nama pengguna ini sudah dipakai. Coba yang lain.",
  },
  player_taken: {
    playerId: "Nama ini sudah dipakai akun lain. Hubungi admin bila itu kamu.",
  },
  player_not_found: {
    playerId: "Nama ini sudah tidak ada. Muat ulang halaman.",
  },
} satisfies Record<string, SignUpErrors>;

export async function daftar(
  _previous: SignUpState,
  formData: FormData,
): Promise<SignUpState> {
  const read = (key: keyof SignUpValues) => String(formData.get(key) ?? "");
  const values: SignUpValues = {
    name: read("name"),
    username: read("username"),
    password: read("password"),
    passwordAgain: read("passwordAgain"),
    playerId: read("playerId"),
  };
  const kept = {
    name: values.name,
    username: values.username,
    playerId: values.playerId,
  };
  const parsed = parseSignUp(values);
  if (!parsed.ok) return { values: kept, errors: parsed.errors };

  const created = await createMemberAccount(getDb(), parsed.data);
  if (!created.ok) return { values: kept, errors: REASONS[created.reason] };

  const result = await signIn(parsed.data.username, parsed.data.password);
  if (result === "member" || result === "admin") redirect("/pemain");
  return {
    values: kept,
    error:
      "Akun sudah dibuat, tetapi gagal masuk otomatis. Masuk lewat halaman Masuk.",
  };
}
