"use server";

import { redirect } from "next/navigation";

import { endDemoSession } from "@/lib/auth/demo-session";

export async function logout() {
  await endDemoSession();
  redirect("/masuk");
}
