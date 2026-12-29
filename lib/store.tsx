"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { clearFiles, deleteFile } from "./files";
import { upgrade } from "./upgrade";
import type { Data, Shoot, Stamp, User } from "./types";

// shortcut: dummy data lives in this browser only, replace load/commit with the API when there is a backend.
const KEY = "vs-shoots-1";

type Context = { seed: Data; now: Stamp; userId?: string };
const StoreContext = createContext<Context | null>(null);

export function StoreProvider({ children, ...value }: Context & { children: React.ReactNode }) {
  return <StoreContext value={value}>{children}</StoreContext>;
}

let data: Data | undefined;
const listeners = new Set<() => void>();

function load(): Data | undefined {
  try {
    const saved = localStorage.getItem(KEY);
    return saved ? upgrade(JSON.parse(saved)) : undefined;
  } catch {
    return undefined;
  }
}

function commit(next: Data) {
  data = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked or full: the change still holds until the page reloads.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== KEY) return;
    data = load() ?? data;
    listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const localNow = (): Stamp =>
  new Date().toLocaleString("sv-SE").slice(0, 16).replace(" ", "T");

function subscribeToClock(listener: () => void) {
  const timer = setInterval(listener, 1000);
  return () => clearInterval(timer);
}

const never = () => () => {};

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore needs StoreProvider");
  const { users, shoots } = useSyncExternalStore(
    subscribe,
    () => (data ??= load() ?? context.seed),
    () => context.seed,
  );
  const now = useSyncExternalStore(subscribeToClock, localNow, () => context.now);
  /** False on the server and first paint, when shoots saved in this browser are not loaded yet. */
  const ready = useSyncExternalStore(never, () => true, () => false);
  const me = users.find((user) => user.id === context.userId);
  return {
    users,
    shoots: shoots.filter((shoot) => !shoot.archived),
    archive: shoots.filter((shoot) => shoot.archived),
    now,
    today: now.slice(0, 10),
    ready,
    me,
  };
}

/** For screens inside the signed-in layout, which only renders them once there is a user. */
export function useApp() {
  const { me, ...store } = useStore();
  if (!me) throw new Error("useApp needs a signed-in user");
  return { ...store, me };
}

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

export function saveShoot(shoot: Shoot) {
  if (data) commit({ ...data, shoots: upsert(data.shoots, shoot) });
}

/** Changes a shoot from its latest saved state, for work that finishes after a wait. */
export function updateShoot(id: string, change: (shoot: Shoot) => Partial<Shoot>) {
  const shoot = data?.shoots.find((s) => s.id === id);
  if (shoot) saveShoot({ ...shoot, ...change(shoot) });
}

export function deleteShoot({ id, files }: Shoot) {
  if (!data) return;
  commit({ ...data, shoots: data.shoots.filter((s) => s.id !== id) });
  // A PDF that fails to go is out of reach anyway, and "Reset demo data" clears it.
  for (const file of files) deleteFile(file.id).catch(() => {});
}

export function saveUser(user: User) {
  if (data) commit({ ...data, users: upsert(data.users, user) });
}

export async function resetDemo() {
  await clearFiles().catch(() => {});
  try {
    localStorage.removeItem(KEY);
  } catch {}
  location.reload();
}

export const newId = () => Date.now().toString(36);
