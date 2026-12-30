"use client";

import { useEffect, useState } from "react";
import { removeDevice, saveDevice } from "./actions";

/** "home-screen" is an iPhone or iPad, where only an app on the home screen can have notifications. */
export type PushState = "loading" | "unsupported" | "home-screen" | "blocked" | "off" | "on";

const KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const register = () => navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
const keep = async (subscription: PushSubscription) => {
  const { endpoint, keys } = subscription.toJSON();
  return saveDevice({ endpoint: endpoint!, p256dh: keys!.p256dh, auth: keys!.auth });
};

/** Whether it was made with the key this site uses now. One made with an older key is refused by the push services. */
const isCurrent = ({ options }: PushSubscription) => {
  const made = options.applicationServerKey && btoa(String.fromCharCode(...new Uint8Array(options.applicationServerKey)));
  return !made || made.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "") === KEY;
};

async function look(userId: string): Promise<PushState> {
  if (!KEY || !("serviceWorker" in navigator) || !("PushManager" in window)) return KEY && /iPhone|iPad/.test(navigator.userAgent) ? "home-screen" : "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const subscription = await (await register()).pushManager.getSubscription();
  if (!subscription || !isCurrent(subscription) || Notification.permission !== "granted") return "off";
  // Once per visit and person, because someone else may have used this browser before.
  if (sessionStorage.getItem("push-saved") !== userId) {
    if ("error" in (await keep(subscription))) return "off";
    sessionStorage.setItem("push-saved", userId);
  }
  return "on";
}

/** Before signing out, so the next person at this computer does not see them. */
export async function stopPush() {
  sessionStorage.removeItem("push-saved");
  const subscription = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
  if (!subscription) return;
  await removeDevice(subscription.endpoint);
  await subscription.unsubscribe();
}

export function usePush(userId: string) {
  const [state, setState] = useState<PushState>("loading");
  const [error, setError] = useState("");
  useEffect(() => { look(userId).then(setState, () => setState("unsupported")); }, [userId]);

  const run = async (work: () => Promise<string | void>) => {
    try {
      setError((await work()) ?? "");
    } catch {
      setError("This browser could not turn on notifications. Try again, or use another browser.");
    }
    setState(await look(userId).catch(() => "unsupported" as const));
  };
  return {
    state, error,
    // The browser only asks after a tap.
    turnOn: () => run(async () => {
      const answer = await Notification.requestPermission();
      if (answer !== "granted") return answer === "default" ? "The browser asked, but got no answer. Tap Turn on again and choose Allow." : undefined;
      await register();
      const { pushManager } = await navigator.serviceWorker.ready;
      const old = await pushManager.getSubscription();
      if (old && !isCurrent(old)) await old.unsubscribe();
      const result = await keep(await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: KEY }));
      if ("error" in result) return result.error;
      sessionStorage.setItem("push-saved", userId);
    }),
    turnOff: () => run(stopPush),
  };
}
