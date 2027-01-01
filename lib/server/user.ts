import "server-only";
import { cookies, headers } from "next/headers";
import { cache } from "react";
import { db } from "./db";
import { makeToken, readToken, SIGNED_IN_DAYS } from "./login";

const COOKIE = "session";

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value || value.length < 32) throw new Error("AUTH_SECRET is missing or shorter than 32 characters. See .env.example.");
  return value;
}

export async function startSession(login: { id: string; version: number }) {
  (await cookies()).set(COOKIE, await makeToken(login, secret()), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24 * SIGNED_IN_DAYS,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Who is making this request, checked against the database once per request. */
export const currentUserId = cache(async () => readToken(db, (await cookies()).get(COOKIE)?.value, secret()));

/** The visitor's IP address. Vercel and Traefik set x-real-ip themselves, so visitors cannot fake it there. */
export async function visitorAddress(): Promise<string> {
  const all = await headers();
  return all.get("x-real-ip") ?? all.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}
