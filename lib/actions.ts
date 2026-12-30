"use server";

import { after } from "next/server";
import { z } from "zod";
import { Refused } from "./changes";
import { localNow, MAX_PDF_MB } from "./schedule";
import { makeChange, readData } from "./server/data";
import { db } from "./server/db";
import type { Change } from "./server/input";
import { withinLimit } from "./server/limit";
import { isPushService, sendNotices } from "./server/push";
import { isStoredPdf, removePdfs, uploadLink } from "./server/storage";
import { currentUserId } from "./server/user";
import type { Data, ProposalFile } from "./types";

type Failed = { error: string };

/** Runs one request for a signed-in person within their limit. Unexpected errors are logged, never shown. */
async function limited<T>(kind: string, max: number, seconds: number, work: (userId: string) => Promise<T>): Promise<T | Failed> {
  try {
    const userId = await currentUserId();
    if (!userId) return { error: "You are signed out. Sign in and try again." };
    if (!(await withinLimit(db, `${kind}:${userId}`, max, seconds))) return { error: `Too many ${kind}s. Wait ${seconds > 60 ? "an hour" : "a minute"} and try again.` };
    return await work(userId);
  } catch (error) {
    if (error instanceof Refused) return { error: error.message };
    console.error(error);
    return { error: "Something went wrong on our side, and nothing was saved. Try again." };
  }
}

/** Makes one change and returns everything as it is now. */
export async function change(input: Change): Promise<{ id: string; data: Data } | (Failed & { data?: Data })> {
  return limited("change", 60, 60, async (userId) => {
    try {
      const { id, unusedFiles, notices } = await makeChange(db, userId, input, localNow());
      after(() => sendNotices(db, notices));
      await removePdfs(unusedFiles);
      return { id, data: await readData(db, userId) };
    } catch (error) {
      // Someone else may have just changed the same thing, so show how it is now.
      if (error instanceof Refused) return { error: error.message, data: await readData(db, userId) };
      throw error;
    }
  });
}

export async function reload(): Promise<{ data: Data } | Failed> {
  return limited("refresh", 30, 60, async (userId) => ({ data: await readData(db, userId) }));
}

const device = z.strictObject({ endpoint: z.string().max(1000).refine(isPushService), p256dh: z.base64url().max(200), auth: z.base64url().max(100) });

/** Sends this person's notifications to this browser from now on. */
export async function saveDevice(input: z.infer<typeof device>): Promise<{ saved: true } | Failed> {
  return limited("notification setting", 60, 60 * 60, async (userId) => {
    const { endpoint, ...keys } = device.safeParse(input).data ?? {};
    if (!endpoint) throw new Refused("This browser's notifications cannot be used.");
    const row = { ...(keys as { p256dh: string; auth: string }), userId };
    await db.pushDevice.upsert({ where: { endpoint }, create: { endpoint, ...row }, update: row });
    return { saved: true };
  });
}

export async function removeDevice(endpoint: string): Promise<{ saved: true } | Failed> {
  return limited("notification setting", 60, 60 * 60, async (userId) => {
    await db.pushDevice.deleteMany({ where: { endpoint: String(endpoint), userId } });
    return { saved: true };
  });
}

const announced = z.strictObject({ name: z.string().trim().min(1).max(200), size: z.int().positive().max(MAX_PDF_MB * 1024 * 1024) });

/** Step 1 of adding a PDF: notes it down and returns the link to send it to. */
export async function startUpload(input: { name: string; size: number }): Promise<{ id: string; url: string } | Failed> {
  return limited("upload", 20, 60 * 60, async (userId) => {
    const file = announced.safeParse(input).data;
    if (!file) throw new Refused("This file cannot be used.");
    // Uploads that never made it onto a project go after a day.
    const old = await db.proposalFile.findMany({ where: { uploadedById: userId, projectId: null, createdAt: { lt: new Date(Date.now() - 86_400_000) } }, select: { id: true } });
    const ids = old.map(({ id }) => id);
    await db.proposalFile.deleteMany({ where: { id: { in: ids }, projectId: null } });
    await removePdfs(ids);
    const { id } = await db.proposalFile.create({ data: { ...file, uploadedById: userId }, select: { id: true } });
    return { id, url: await uploadLink(id, file.size) };
  });
}

/** Step 2: checks what arrived in storage. Only then can it go on a project. */
export async function finishUpload(id: string): Promise<ProposalFile | Failed> {
  return limited("upload check", 60, 60 * 60, async (userId) => {
    const where = { id: z.uuid().safeParse(id).data ?? "00000000-0000-0000-0000-000000000000", uploadedById: userId, projectId: null };
    const file = await db.proposalFile.findFirst({ where, select: { id: true, name: true, size: true } });
    if (!file) throw new Refused("This upload has expired. Add the PDF again.");
    if (!(await isStoredPdf(file.id, file.size))) {
      await db.proposalFile.deleteMany({ where });
      await removePdfs([file.id]);
      throw new Refused(`${file.name} did not arrive as a PDF. Add it again.`);
    }
    await db.proposalFile.update({ where: { id: file.id }, data: { readyAt: new Date() } });
    return file;
  });
}
