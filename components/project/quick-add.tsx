"use client";

import { useState } from "react";
import { can } from "@/lib/schedule";
import { save, useApp } from "@/lib/store";
import type { Project, Stage } from "@/lib/types";
import { Icon } from "../ui/icon";

/** Type a name, press Enter, type the next one. Who and when can follow later. */
export function QuickAdd({ project, stage }: { project: Project; stage: Stage }) {
  const { me } = useApp();
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState<string[]>([]);
  const [error, setError] = useState("");
  if (!can(me, "tasks", project.space) || project.archived) return null;

  async function add(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("title") as HTMLInputElement;
    const title = input.value.trim();
    if (!title) return;
    input.value = "";
    setSending((all) => [...all, title]);
    const result = await save({ do: "addTask", id: project.id, stage: stage.id, task: { title } });
    setSending((all) => all.toSpliced(all.indexOf(title), 1));
    setError(result.error ? `"${title}" was not added. ${result.error}` : "");
  }
  return (
    <div className="pt-1">
      {sending.map((title, i) => <p key={i} className="flex min-h-10 items-center px-3 text-mute">{title}</p>)}
      {open ? (
        <form onSubmit={add} className="flex items-center gap-1 rounded-xl bg-white p-1 ring-1 ring-ink">
          <input name="title" autoFocus maxLength={120} autoComplete="off" aria-label={`New task in ${stage.name}`} placeholder="Task name" onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); }} onBlur={(e) => { if (!e.target.value) setOpen(false); }} className="min-h-10 min-w-0 flex-1 bg-transparent px-2 text-body outline-none placeholder:text-mute" />
          <button onMouseDown={(e) => e.preventDefault()} className="min-h-10 rounded-lg glass-clear press px-4 text-small font-medium">Add</button>
        </form>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-10 w-full items-center justify-center gap-2 rounded-full glass-clear press px-3 text-small font-medium"><Icon name="plus" size={16} /> Add task<span className="sr-only"> to {stage.name}</span></button>
      )}
      <p role="alert" className="px-3 pt-1 text-small text-red empty:hidden">{error}</p>
    </div>
  );
}
