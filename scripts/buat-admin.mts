// Membuat akun, atau mengganti kata sandinya bila nama penggunanya sudah ada:
//   npm run admin:buat
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";

import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";

import {
  accountInputProblem,
  type AccountRole,
  PASSWORD_MIN,
  saveAccount,
} from "../lib/auth/save-account.ts";

const env: Record<string, string> = {};
config({ path: ".env.local", processEnv: env, quiet: true });
const connectionString = env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

if (!connectionString) fail("DATABASE_URL tidak ditemukan di .env.local.");
if (!process.stdin.isTTY)
  fail("Jalankan langsung di terminal, supaya kata sandi tidak ikut tercatat.");

let hidden = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const terminal = createInterface({
  input: process.stdin,
  output,
  terminal: true,
});

/** Ketikan kata sandi tidak ditampilkan. */
async function askPassword(label: string) {
  process.stdout.write(label);
  hidden = true;
  const answer = await terminal.question("");
  hidden = false;
  process.stdout.write("\n");
  return answer;
}

const username = await terminal.question("Nama pengguna: ");
const kind = await terminal.question(
  "Jenis akun, ketik admin atau biasa (kosong = admin): ",
);
const role: AccountRole | undefined = (
  { "": "admin", admin: "admin", biasa: "member" } as const
)[kind.trim().toLowerCase()];
if (!role) fail("Jenis akun harus admin atau biasa.");
const password = await askPassword(
  `Kata sandi (minimal ${PASSWORD_MIN} karakter): `,
);
const repeated = await askPassword("Ulangi kata sandi: ");
terminal.close();

const problem =
  accountInputProblem({ username, password }) ??
  (password === repeated ? null : "Kedua kata sandi tidak sama.");
if (problem) fail(problem);

const client = new Client({ connectionString });
await client.connect();
try {
  const result = await saveAccount(drizzle({ client }), {
    username,
    password,
    role,
  });
  console.log(
    result === "created"
      ? "Akun dibuat."
      : "Kata sandi diganti. Sesi lama akun ini sudah dikeluarkan.",
  );
} finally {
  await client.end();
}
