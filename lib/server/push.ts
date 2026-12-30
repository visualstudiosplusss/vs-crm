import "server-only";
import { sendNotification, WebPushError } from "web-push";
import type { PrismaClient } from "../generated/prisma/client";
import type { Notice } from "./notices";

/** The push services of the browsers. The address comes from the visitor, so nothing else is ever called. */
export const isPushService = (url: string) =>
  URL.canParse(url) && new URL(url).protocol === "https:" && /(^|\.)(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(new URL(url).hostname);

/** Sends to every browser of everyone concerned. The text is encrypted, so the push services cannot read it. */
export async function sendNotices(db: PrismaClient, notices: Notice[]) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!notices.length || !publicKey || !privateKey) return;
  const devices = await db.pushDevice.findMany({ where: { userId: { in: notices.flatMap((notice) => notice.to) } } });
  const gone = new Set<string>();
  await Promise.all(notices.flatMap(({ to, ...message }) => devices.filter((device) => to.includes(device.userId)).map(async ({ endpoint, p256dh, auth }) => {
    try {
      // The push services want a contact. This one is generic on purpose.
      await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(message), { vapidDetails: { subject: "mailto:push@example.com", publicKey, privateKey }, TTL: 86_400, urgency: "high", timeout: 5000 });
    } catch (error) {
      const status = error instanceof WebPushError ? error.statusCode : undefined;
      // The browser no longer wants them.
      if (status === 404 || status === 410) gone.add(endpoint);
      else console.error("A notification was not sent.", status ?? error);
    }
  })));
  if (gone.size) await db.pushDevice.deleteMany({ where: { endpoint: { in: [...gone] } } });
}
