"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useActionState, useEffect, useRef } from "react";

import { login, type LoginState } from "@/app/masuk/actions";
import { Field } from "@/components/admin/field";
import { primaryButton } from "@/components/admin/styles";

const INITIAL: LoginState = { username: "" };

async function submitLogin(
  previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  try {
    return await login(previous, formData);
  } catch (error) {
    // Pindah halaman setelah berhasil masuk juga dikirim sebagai error.
    unstable_rethrow(error);
    return {
      username: String(formData.get("username") ?? ""),
      error: "Server tidak bisa dihubungi. Periksa internet, lalu coba lagi.",
    };
  }
}

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(submitLogin, INITIAL);
  const usernameRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Kata sandi dikosongkan setelah gagal, jadi isian itu yang perlu diisi ulang.
  useEffect(() => {
    if (state.fieldErrors?.username) usernameRef.current?.focus();
    else if (state.fieldErrors?.password || state.error)
      passwordRef.current?.focus();
  }, [state]);

  return (
    <form action={formAction} noValidate className="mt-6 space-y-5">
      <Field
        name="username"
        label="Nama pengguna"
        error={state.fieldErrors?.username}
      >
        {(props) => (
          <input
            {...props}
            ref={usernameRef}
            type="text"
            required
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            defaultValue={state.username}
          />
        )}
      </Field>
      <Field
        name="password"
        label="Kata sandi"
        error={state.fieldErrors?.password}
      >
        {(props) => (
          <input
            {...props}
            ref={passwordRef}
            type="password"
            required
            autoComplete="current-password"
          />
        )}
      </Field>
      <div role="status" className="font-semibold text-navy empty:hidden">
        {state.error ? <p className="bg-tint p-4">{state.error}</p> : null}
        {state.isMember ? (
          <p className="bg-tint p-4">
            Akun {state.username} benar, tetapi bukan admin. Klasemen, jadwal,
            dan patungan bisa dilihat tanpa masuk.{" "}
            <Link href="/" className="inline-block py-2 underline">
              Buka beranda
            </Link>
          </p>
        ) : null}
      </div>
      <button
        type="submit"
        disabled={isPending}
        className={`${primaryButton} w-full disabled:opacity-70`}
      >
        {isPending ? "Memeriksa..." : "Masuk"}
      </button>
    </form>
  );
}
