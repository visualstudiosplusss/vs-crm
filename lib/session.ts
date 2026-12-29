"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

// shortcut: no password and an unsigned cookie, demo only. Replace with real auth before real data.
export async function signIn(userId: string) {
  (await cookies()).set("user", userId, { httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  redirect("/");
}

export async function signOut() {
  (await cookies()).delete("user");
  redirect("/login");
}
