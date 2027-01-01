"use client";

import { useSyncExternalStore } from "react";
import { usePush, type PushState } from "@/lib/push";
import { useApp } from "@/lib/store";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Section } from "../ui/section";
import { button } from "../ui/styles";

const TEXT: Record<PushState, string> = {
  loading: "Checking this browser…",
  unsupported: "This browser cannot show notifications.",
  "home-screen": "On an iPhone or iPad, tap Share, then Add to Home Screen. Open the app from there to turn them on.",
  blocked: "This browser blocks them. Allow notifications for this site in the browser's settings, then open this page again.",
  off: "Hear about new work, client changes and comments, even when the app is closed.",
  on: "On for this browser.",
};

export function NotificationsSection() {
  const { state, error, turnOn, turnOff } = usePush(useApp().me.id);
  return (
    <Section title="Notifications">
      <p className="text-mute">{TEXT[state]}</p>
      {state === "off" && <button onClick={turnOn} className={`${button()} mt-4`}><Icon name="bell" size={20} /> Turn on</button>}
      {state === "on" && <button onClick={turnOff} className={`${button("line")} mt-4`}>Turn off</button>}
      <p role="alert" className="mt-2 text-small text-red empty:hidden">{error}</p>
    </Section>
  );
}

const HIDDEN = "push-banner-hidden";
const subscribe = (listener: () => void) => { addEventListener("storage", listener); return () => removeEventListener("storage", listener); };

/** Offers notifications on the home page until they are on or someone says no. */
export function NotificationsBanner() {
  const { state, error, turnOn } = usePush(useApp().me.id);
  const hidden = useSyncExternalStore(subscribe, () => !!localStorage.getItem(HIDDEN), () => true);
  if (state !== "off" || hidden) return null;
  return (
    <aside aria-label="Notifications" className="mb-4 rounded-block pane py-2 pr-2 pl-4">
      <div className="flex items-center gap-3">
        <Icon name="bell" size={24} />
        <p className="flex min-w-0 flex-1 items-center justify-between gap-3"><span className="font-medium max-sm:text-small">Hear about new work</span><button onClick={turnOn} className="min-h-10 shrink-0 rounded-full glass-clear press px-4 text-small font-medium">Turn on</button></p>
        <IconButton icon="close" label="Not now" onClick={() => { localStorage.setItem(HIDDEN, "1"); dispatchEvent(new Event("storage")); }} />
      </div>
      <p role="alert" className="text-small empty:hidden">{error}</p>
    </aside>
  );
}
