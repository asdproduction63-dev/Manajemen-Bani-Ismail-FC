"use client";

import Link from "next/link";
import { useActionState } from "react";

import { daftar, type SignUpState } from "@/app/daftar/actions";
import { Field } from "@/components/admin/field";
import { primaryButton } from "@/components/admin/styles";
import type { ClaimablePlayer } from "@/lib/db/queries/members";
import { PASSWORD_MIN } from "@/lib/member-form";

export function SignUpForm({ players }: { players: ClaimablePlayer[] }) {
  const [state, action, isPending] = useActionState<SignUpState, FormData>(
    daftar,
    { values: { name: "", username: "", playerId: "" } },
  );
  const teams = [...new Set(players.map((player) => player.teamName))];

  return (
    <form action={action} noValidate className="mt-8 space-y-5">
      <Field
        name="playerId"
        label="Nama kamu di daftar pemain"
        hint="Pilih namamu supaya gol, tim, dan pendaftaranmu tersambung. Belum ada? Pilih yang paling bawah."
        error={state.errors?.playerId}
      >
        {(props) => (
          <select
            {...props}
            defaultValue={state.values.playerId}
            key={state.values.playerId}
          >
            {teams.map((team) => (
              <optgroup key={team} label={team}>
                {players
                  .filter((player) => player.teamName === team)
                  .map((player) => (
                    <option key={player.id} value={player.id}>
                      {player.name}
                    </option>
                  ))}
              </optgroup>
            ))}
            <option value="">Nama saya belum ada di daftar</option>
          </select>
        )}
      </Field>
      <Field
        name="name"
        label="Nama panggilan"
        hint="Tampil di daftar yang ikut series."
        error={state.errors?.name}
      >
        {(props) => (
          <input
            {...props}
            type="text"
            autoComplete="nickname"
            defaultValue={state.values.name}
          />
        )}
      </Field>
      <Field
        name="username"
        label="Nama pengguna untuk masuk"
        hint="Huruf kecil, angka, titik, atau garis bawah. Mis. evan_n."
        error={state.errors?.username}
      >
        {(props) => (
          <input
            {...props}
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            defaultValue={state.values.username}
          />
        )}
      </Field>
      <Field
        name="password"
        label="Kata sandi"
        hint={`Minimal ${PASSWORD_MIN} karakter.`}
        error={state.errors?.password}
      >
        {(props) => (
          <input {...props} type="password" autoComplete="new-password" />
        )}
      </Field>
      <Field
        name="passwordAgain"
        label="Ulangi kata sandi"
        error={state.errors?.passwordAgain}
      >
        {(props) => (
          <input {...props} type="password" autoComplete="new-password" />
        )}
      </Field>
      <div role="status" className="font-semibold text-navy empty:hidden">
        {state.error ? <p className="bg-tint p-4">{state.error}</p> : null}
      </div>
      <button
        type="submit"
        disabled={isPending}
        className={`${primaryButton} w-full disabled:opacity-70`}
      >
        {isPending ? "Membuat akun..." : "Buat akun pemain"}
      </button>
      <p>
        Sudah punya akun?{" "}
        <Link
          href="/masuk"
          className="inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4"
        >
          Masuk
        </Link>
      </p>
    </form>
  );
}
