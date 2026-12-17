import { betterAuth, type BetterAuthOptions } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import {
  accounts,
  rateLimits,
  sessions,
  users,
  verifications,
} from "@/lib/db/schema";

type Env = Partial<Record<string, string>>;

/** Alamat situs: BETTER_AUTH_URL bila diisi, lalu alamat dari Vercel, lalu localhost. */
function readBaseUrl(env: Env): {
  baseURL: BetterAuthOptions["baseURL"];
  secure: boolean;
} {
  if (env.BETTER_AUTH_URL) {
    return {
      baseURL: env.BETTER_AUTH_URL,
      secure: env.BETTER_AUTH_URL.startsWith("https://"),
    };
  }
  const hosts = [
    env.VERCEL_PROJECT_PRODUCTION_URL,
    env.VERCEL_BRANCH_URL,
    env.VERCEL_URL,
  ].filter((host) => host !== undefined && host !== "") as string[];
  return hosts.length > 0
    ? { baseURL: { allowedHosts: hosts, protocol: "https" }, secure: true }
    : {
        baseURL: { allowedHosts: ["localhost:*"], protocol: "http" },
        secure: false,
      };
}

/** Login admin dengan email dan kata sandi. Pendaftaran umum ditutup. */
export function createAuth(
  db: Parameters<typeof drizzleAdapter>[0],
  env: Env,
) {
  const secret = env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("BETTER_AUTH_SECRET belum diisi (minimal 32 karakter).");
  }
  const { baseURL, secure } = readBaseUrl(env);
  return betterAuth({
    appName: "Management Bani Ismail FC",
    secret,
    baseURL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        rateLimit: rateLimits,
      },
    }),
    // Akun admin hanya dibuat lewat `npm run admin:buat`.
    emailAndPassword: { enabled: true, disableSignUp: true },
    user: {
      additionalFields: {
        role: { type: "string", input: false },
      },
    },
    rateLimit: {
      enabled: true,
      storage: "database",
      customRules: { "/sign-in/email": { window: 60, max: 5 } },
    },
    advanced: { useSecureCookies: secure },
    telemetry: { enabled: false },
  });
}
