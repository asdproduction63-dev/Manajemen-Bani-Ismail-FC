export type DemoRole = "admin" | "member";
type DemoAccount = { username: string; password: string; role: DemoRole };

/**
 * Akun dummy dari DEMO_ACCOUNTS, hanya saat `next dev`. Null berarti login
 * tiruan tidak tersedia, misalnya di situs yang sudah tayang.
 */
export function readDemoAccounts(
  env: Partial<Record<string, string>>,
): DemoAccount[] | null {
  if (env.NODE_ENV !== "development" || !env.DEMO_ACCOUNTS) return null;
  return JSON.parse(env.DEMO_ACCOUNTS) as DemoAccount[];
}

/** Nama pengguna tidak membedakan huruf besar, kata sandi harus persis. */
export function findDemoRole(
  accounts: DemoAccount[],
  username: string,
  password: string,
): DemoRole | null {
  const name = username.trim().toLowerCase();
  const match = accounts.find(
    (account) =>
      account.username.toLowerCase() === name && account.password === password,
  );
  return match?.role ?? null;
}
