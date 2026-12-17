import { expect, it } from "vitest";

import { findDemoRole, readDemoAccounts } from "@/lib/auth/demo";

const DEMO_ACCOUNTS = JSON.stringify([
  { username: "pengelola", password: "sandi-contoh-1", role: "admin" },
  { username: "pemain", password: "sandi-contoh-2", role: "member" },
]);

it("membedakan admin dan pengguna biasa", () => {
  const accounts = readDemoAccounts({
    NODE_ENV: "development",
    DEMO_ACCOUNTS,
  })!;
  expect(findDemoRole(accounts, " Pengelola ", "sandi-contoh-1")).toBe("admin");
  expect(findDemoRole(accounts, "pemain", "sandi-contoh-2")).toBe("member");
  expect(findDemoRole(accounts, "pemain", "sandi-contoh-1")).toBeNull();
  expect(findDemoRole(accounts, "pengelola", "SANDI-CONTOH-1")).toBeNull();
});

it("tidak pernah aktif di luar mode pengembangan", () => {
  expect(
    readDemoAccounts({ NODE_ENV: "production", DEMO_ACCOUNTS }),
  ).toBeNull();
  expect(readDemoAccounts({ NODE_ENV: "development" })).toBeNull();
});
