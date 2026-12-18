"use server";

import { redirect } from "next/navigation";

import { readDemoAccounts } from "@/lib/auth/demo";
import { endDemoSession } from "@/lib/auth/demo-session";
import { signOut } from "@/lib/auth/sign-in";

export async function logout() {
  if (readDemoAccounts(process.env)) await endDemoSession();
  else await signOut();
  redirect("/masuk");
}
