"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "./server/db";
import { withinLimit } from "./server/limit";
import { checkLogin } from "./server/login";
import { endSession, startSession, visitorAddress } from "./server/user";

const input = z.object({ email: z.string().trim().toLowerCase().min(1).max(200), password: z.string().min(1).max(200) });
const WINDOW = 15 * 60;

/** Signs in from the form, or returns why not. */
export async function signIn(_: string, form: FormData): Promise<string> {
  const { data } = input.safeParse({ email: form.get("email"), password: form.get("password") });
  if (!data) return "Fill in your email and password.";
  const address = await visitorAddress();
  // Per email and address, so a stranger guessing elsewhere cannot lock someone out. The last one stops a guess spread over many addresses.
  const allowed = await withinLimit(db, `sign-in:${address}`, 20, WINDOW)
    && await withinLimit(db, `sign-in:${data.email}:${address}`, 5, WINDOW)
    && await withinLimit(db, `sign-in:${data.email}`, 50, WINDOW);
  if (!allowed) return "Too many tries. Wait 15 minutes and try again.";
  const login = await checkLogin(db, data.email, data.password);
  if (!login) return "This email and password do not match.";
  await startSession(login);
  redirect("/");
}

export async function signOut() {
  await endSession();
  redirect("/login");
}
