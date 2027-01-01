"use client";

import { createContext, useContext, useEffect, useSyncExternalStore } from "react";
import { change as sendChange, reload } from "./actions";
import { applyChange } from "./changes";
import { hasShoots } from "./projects";
import { localNow } from "./schedule";
import type { Change } from "./server/input";
import type { Data, Stamp } from "./types";

type Context = { data: Data; now: Stamp; userId: string };
const StoreContext = createContext<Context | null>(null);

/** Shown before the server answers, and taken back if it says no. The rest waits, because the server has a say in the result. */
const AT_ONCE: Change["do"][] = ["archive", "startDay", "endDay", "undoDay", "setProposal", "removeFile", "setKit", "setRole", "setAlso", "removeKit", "stepBack", "finishStep", "renameSpace", "setupSpace", "editTask", "moveTask", "tickTodo", "removeTodo", "deleteTask", "editStage", "moveColumn", "deleteStage", "removeTitle", "editErrand", "tickErrand", "deleteErrand", "answerLeave", "removeLeave", "joinSpace"];

/** What the server last said, for the person signed in here. */
let saved: { userId: string; data: Data; at: number } | undefined;
let waiting: { change: Change; now: Stamp }[] = [];
let shown: Data | undefined;
let notice = "";
const listeners = new Set<() => void>();

function show() {
  const me = saved?.data.users.find((user) => user.id === saved?.userId);
  shown = me && waiting.reduce((data, { change, now }) => {
    try {
      return applyChange(data, me, change, { now, id: "" });
    } catch {
      return data;
    }
  }, saved!.data);
  listeners.forEach((listener) => listener());
}

function take(userId: string, data: Data) {
  if (saved?.userId !== userId) waiting = [];
  saved = { userId, data, at: Date.now() };
  show();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Saves a change. Resolves to the id of what changed, or to an error to show. */
export async function save(change: Change): Promise<{ id: string; error?: undefined } | { error: string }> {
  const userId = saved?.userId;
  if (!userId) return { error: "The page is still loading. Try again." };
  const entry = { change, now: localNow() };
  if (AT_ONCE.includes(change.do)) {
    waiting = [...waiting, entry];
    show();
  }
  const result = await sendChange(change).catch(() => ({ error: "No answer from the server. Check your connection, then see if the change was saved.", data: undefined }));
  waiting = waiting.filter((other) => other !== entry);
  if (saved?.userId === userId) take(userId, result.data ?? saved.data);
  return "error" in result ? { error: result.error } : { id: result.id };
}

/** Saves a change made with one tap, where a problem has no place of its own on the page. */
export async function tap(change: Change) {
  setNotice((await save(change)).error ?? "");
}

export function setNotice(text: string) {
  notice = text;
  listeners.forEach((listener) => listener());
}

export const useNotice = () => useSyncExternalStore(subscribe, () => notice, () => "");

export function StoreProvider({ children, ...value }: Context & { children: React.ReactNode }) {
  const { userId, data } = value;
  useEffect(() => take(userId, data), [userId, data]);
  useEffect(() => {
    // Shows what others changed when someone comes back to the app. No timer, so an open page costs nothing.
    const refresh = async () => {
      if (document.hidden || waiting.length || !saved || Date.now() - saved.at < 30_000) return;
      saved.at = Date.now();
      const result = await reload().catch(() => undefined);
      if (result && "data" in result && saved.userId === userId) take(userId, result.data);
    };
    // A notification came in, so there is something new. A page in the background waits until someone looks.
    const changed = () => { if (saved) saved.at = 0; refresh(); };
    document.addEventListener("visibilitychange", refresh);
    navigator.serviceWorker?.addEventListener("message", changed);
    return () => { document.removeEventListener("visibilitychange", refresh); navigator.serviceWorker?.removeEventListener("message", changed); };
  }, [userId]);
  return <StoreContext value={value}>{children}</StoreContext>;
}

function subscribeToClock(listener: () => void) {
  const timer = setInterval(listener, 1000);
  return () => clearInterval(timer);
}

/** For screens inside the signed-in layout, which only renders them for someone with an account. */
export function useApp() {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useApp needs StoreProvider");
  const { users, spaces, templates, projects, shoots, kit, titles, works, errands, leaves, hidden } = useSyncExternalStore(
    subscribe,
    () => (saved?.userId === context.userId && shown) || context.data,
    () => context.data,
  );
  const now = useSyncExternalStore(subscribeToClock, () => localNow(), () => context.now);
  const me = users.find((user) => user.id === context.userId)!;
  return {
    me,
    /** Whether anything they work in has shoots. A web team never sees shoots, crew or kit. */
    films: shoots.length > 0 || projects.some((project) => !project.archived && project.steps.includes("shooting")) || spaces.some((space) => hasShoots(space) && (me.role === "admin" || me.spaces?.includes(space.id))),
    users: users.filter((user) => !user.removed),
    /** With deleted accounts, to name who did finished work. */
    everyone: users,
    titles,
    works: works.filter((work) => !work.removed),
    /** With removed ones, to name what was done on finished shoots. */
    allWorks: works,
    errands,
    templates,
    leaves,
    spaces,
    projects: projects.filter((project) => !project.archived),
    oldProjects: projects.filter((project) => project.archived),
    shoots: shoots.filter((shoot) => !shoot.archived),
    /** All shoots that take people and kit, with those in spaces this person does not see. Only to see who and what is free. */
    booked: [...shoots.filter((shoot) => !shoot.archived), ...(hidden ?? [])],
    archive: shoots.filter((shoot) => shoot.archived),
    kit: kit.filter((item) => !item.removed),
    allKit: kit,
    now,
    today: now.slice(0, 10),
  };
}
