"use client";

import { useState } from "react";
import { byWork, titleOf } from "@/lib/schedule";
import type { TaskInput } from "@/lib/server/input";
import { save, useApp } from "@/lib/store";
import type { Project, Task } from "@/lib/types";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";
import { PRIORITY } from "./task-labels";

const FIELDS = ["title", "assignee", "priority", "start", "due", "link", "details"] as const;

/** Plans a task: what, who and by when. Adds a new one to `stage`, or changes `task`. */
export function TaskForm({ project, task, stage, onDone }: { project: Project; task?: Task; stage?: string; onDone: () => void }) {
  const { users } = useApp();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const values = new FormData(event.currentTarget);
    // Only what changed, so an edit made elsewhere in the meantime stays.
    const fields = Object.fromEntries(FIELDS.map((key) => [key, String(values.get(key)).trim() || null]).filter(([key, value]) => value !== (task?.[key as keyof Task] ?? null))) as TaskInput;
    if (values.get("title") === "" || fields.title === null) return setError("Give the task a name.");
    if (!Object.keys(fields).length) return onDone();
    setSaving(true);
    const result = await save(task ? { do: "editTask", id: project.id, task: task.id, fields } : { do: "addTask", id: project.id, ...(stage && { stage }), task: { ...fields, title: fields.title! } });
    setSaving(false);
    if (result.error) return setError(result.error);
    onDone();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Labelled label="Task"><input name="title" required maxLength={120} defaultValue={task?.title} autoFocus={!task} autoComplete="off" placeholder="Rough cut" className={field} /></Labelled>
      <div className="grid grid-cols-2 gap-4">
        <Labelled label="Assigned to">
          <select name="assignee" defaultValue={task?.assignee ?? ""} className={field}>
            <option value="">Nobody yet</option>
            {[...users].sort(byWork).map((user) => <option key={user.id} value={user.id}>{user.name}, {titleOf(user).toLowerCase()}</option>)}
          </select>
        </Labelled>
        <Labelled label="Priority">
          <select name="priority" defaultValue={task?.priority ?? ""} className={field}>
            <option value="">Normal</option>
            {Object.entries(PRIORITY).map(([value, { label }]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Labelled>
        <Labelled label="Start"><input name="start" type="date" defaultValue={task?.start} className={field} /></Labelled>
        <Labelled label="Due date"><input name="due" type="date" defaultValue={task?.due} className={field} /></Labelled>
      </div>
      <Labelled label="Google Drive link (optional)"><input name="link" type="url" maxLength={1000} defaultValue={task?.link} placeholder="https://drive.google.com/…" className={field} /></Labelled>
      <Labelled label="Description (optional)"><textarea name="details" rows={3} maxLength={5000} defaultValue={task?.details} className={field} /></Labelled>
      <p role="alert" className="text-small text-red empty:hidden">{error}</p>
      <button disabled={saving} className={`${button()} w-full`}>{saving ? "Saving" : task ? "Save task" : "Add task"}</button>
    </form>
  );
}
