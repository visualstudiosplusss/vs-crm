import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { jwtVerify, SignJWT } from "jose";
import type { PrismaClient } from "../generated/prisma/client.ts";

const derive = promisify(scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;
export const SIGNED_IN_DAYS = 30;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${(await derive(password, salt, 64)).toString("hex")}`;
}

type Login = { id: string; version: number };

/** The account for an email and password, or nothing. Takes as long for an unknown email, so it does not give away who has one. */
export async function checkLogin(db: PrismaClient, email: string, password: string): Promise<Login | undefined> {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true, password: true } });
  const [salt, hash] = (user?.password?.hash ?? `${"0".repeat(32)}:${"0".repeat(128)}`).split(":");
  const right = timingSafeEqual(await derive(password, salt, 64), Buffer.from(hash, "hex"));
  return right && user?.password ? { id: user.id, version: user.password.version } : undefined;
}

export const makeToken = ({ id, version }: Login, secret: string) =>
  new SignJWT({ version }).setProtectedHeader({ alg: "HS256" }).setSubject(id).setIssuedAt().setExpirationTime(`${SIGNED_IN_DAYS}d`).sign(new TextEncoder().encode(secret));

/** Who a token belongs to, if it is ours, not expired, and from their current password. */
export async function readToken(db: PrismaClient, token: string | undefined, secret: string, currentDate = new Date()): Promise<string | undefined> {
  if (!token) return undefined;
  const claims = await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"], currentDate }).catch(() => undefined);
  const { sub, version } = claims?.payload ?? {};
  if (!sub) return undefined;
  const password = await db.password.findUnique({ where: { userId: sub }, select: { version: true } });
  return password && password.version === version ? sub : undefined;
}
