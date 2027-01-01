"use client";

import { useState } from "react";
import { can } from "@/lib/schedule";
import { save, tap, useApp } from "@/lib/store";
import { canMoveTask } from "@/lib/tasks";
import type { Project, Task } from "@/lib/types";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { field, meta } from "../ui/styles";

/** The to-do list of a card. `short` is for on the board: a count that opens the list. */
export function Todos({ project, task, short }: { project: Project; task: Task; short?: boolean }) {
  const { me } = useApp();
  const [open, setOpen] = useState(false);
  const [adding, setAdding] = useState(!short);
  const [error, setError] = useState("");
  const [sending, setSending] = useState<string[]>([]);
  const plans = can(me, "tasks", project.space) && !project.archived;
  const ticks = canMoveTask(me, project, task);
  const done = task.todos.filter((todo) => todo.done).length;

  async function add(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = event.currentTarget.elements.namedItem("todo") as HTMLInputElement;
    const text = input.value.trim();
    if (!text) return;
    // Lists are typed in one go, so the next line can be typed while this one is saved.
    input.value = "";
    setSending((all) => [...all, text]);
    const result = await save({ do: "addTodo", id: project.id, task: task.id, text });
    setSending((all) => all.toSpliced(all.indexOf(text), 1));
    setError(result.error ? `"${text}" was not added. ${result.error}` : "");
  }

  if (!task.todos.length && !plans) return null;
  const items = (
    <div className={short ? "relative z-1 order-1 w-full px-2 text-small" : "mt-6 border-t border-line pt-4"}>
      {!short && <h3 className="font-medium">To-dos{task.todos.length > 0 && <span className="font-normal text-mute"> {done} of {task.todos.length}</span>}</h3>}
      {task.todos.length > 0 && (
        <ul className={short ? "mt-1" : "mt-2"}>
          {task.todos.map((todo) => (
            <li key={todo.id} className="flex items-center gap-2">
              <label className={`flex min-h-10 min-w-0 flex-1 items-center gap-2 ${ticks ? "cursor-pointer" : ""}`}>
                <input type="checkbox" checked={todo.done} disabled={!ticks} onChange={() => tap({ do: "tickTodo", id: project.id, task: task.id, todo: todo.id, done: !todo.done })} className="peer sr-only" />
                <span aria-hidden className={`grid size-5 shrink-0 place-items-center rounded-md border text-white peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${ticks ? "border-ink" : "border-line"}`}>{todo.done && <Icon name="check" size={14} />}</span>
                <span className={`min-w-0 break-words ${todo.done ? "text-mute line-through" : ""}`}>{todo.text}</span>
              </label>
              {plans && !short && <IconButton icon="close" label={`Remove ${todo.text}`} onClick={() => tap({ do: "removeTodo", id: project.id, task: task.id, todo: todo.id })} />}
            </li>
          ))}
        </ul>
      )}
      {sending.map((text, i) => <p key={i} className="flex min-h-10 items-center gap-2 text-mute"><span aria-hidden className="size-5 shrink-0 rounded-md border border-line" /><span className="min-w-0 break-words">{text}</span></p>)}
      {plans && (adding ? (
        <form onSubmit={add} className="mt-2 flex items-center gap-2">
          <input name="todo" required maxLength={200} autoFocus={short} autoComplete="off" aria-label={`New to-do for ${task.title}`} placeholder="New to-do" onKeyDown={(e) => { if (short && e.key === "Escape") setAdding(false); }} onBlur={(e) => { if (short && !e.target.value) setAdding(false); }} className={`${field} ${short ? "min-h-10! px-2!" : ""}`} />
          <button aria-label="Add to-do" onMouseDown={(e) => e.preventDefault()} className={`grid shrink-0 place-items-center rounded-full glass-clear press ${short ? "size-10" : "size-12"}`}><Icon name="plus" size={18} /></button>
        </form>
      ) : (
        <button type="button" onClick={() => setAdding(true)} className="mt-1 flex min-h-10 items-center gap-2 rounded-full glass-clear press px-4 text-small font-medium"><Icon name="plus" size={16} /> Add to-do</button>
      ))}
      <p role="alert" className="mt-1 text-small text-red empty:hidden">{error}</p>
    </div>
  );
  if (!short) return items;
  const total = task.todos.length;
  return (
    <>
      <button type="button" aria-expanded={open} aria-label={total ? `To-dos of ${task.title}, ${done} of ${total} done` : `Add a to-do to ${task.title}`} onClick={() => { setOpen(!open); setAdding(!open && !total); }} className={`${meta} ${total ? "" : "text-mute"}`}>
        <Icon name="todo" size={16} /> {total ? `${done}/${total}` : "To-do"}
      </button>
      {open && items}
    </>
  );
}
