"use client";

import { useState } from "react";
import { can } from "@/lib/schedule";
import { save, useApp } from "@/lib/store";
import { lastReview } from "@/lib/tasks";
import type { Project, Task } from "@/lib/types";
import { Icon } from "../ui/icon";
import { button, field } from "../ui/styles";

export const Verdict = ({ approved }: { approved: boolean }) => (
  <span className={`inline-block rounded-full px-2 py-1 text-tiny font-medium ${approved ? "bg-green" : "bg-ink text-white"}`}>{approved ? "Client approved" : "Client wants changes"}</span>
);

/** In a stage where the client answers: the manager writes down what they said. Anywhere else: the last answer. */
export function TaskReview({ project, task, short }: { project: Project; task: Task; /** For on the board, where the comments are out of sight. */ short?: boolean }) {
  const { me } = useApp();
  const [writing, setWriting] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const at = project.stages.findIndex((stage) => stage.id === task.stage);
  const last = lastReview(task);

  if (!project.stages[at]?.review) return last && short ? <div className="mt-2"><Verdict approved={last.approved!} />{!last.approved && <p className="mt-2 line-clamp-3 text-small break-words whitespace-pre-line">{last.text}</p>}</div> : null;
  if (!can(me, "tasks", project.space) || project.archived) return <p className="mt-2 text-small text-mute">With the client</p>;

  const size = `w-full ${short ? "min-h-10! text-small!" : ""}`;
  const answer = async (approved: boolean, text = "") => {
    if (saving) return;
    setSaving(true);
    const result = await save({ do: "reviewTask", id: project.id, task: task.id, stage: task.stage, approved, text });
    setSaving(false);
    setError(result.error ?? "");
    if (!result.error) setWriting(false);
  };
  return (
    <div className="relative z-1 mt-4 grid gap-2">
      {writing ? (
        <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); answer(false, String(new FormData(e.currentTarget).get("changes")).trim()); }}>
          <label className="grid gap-2">
            <span className="text-small font-medium">What should change?</span>
            <textarea name="changes" required autoFocus rows={4} maxLength={2000} placeholder={"Shorter intro\nBigger logo at the end"} className={field} />
          </label>
          <p className="text-tiny text-mute">Each line becomes a to-do, and the task goes back to {project.stages[Math.max(at - 1, 0)].name}.</p>
          <button disabled={saving} className={`${button()} ${size}`}>Send to editor</button>
          <button type="button" onClick={() => { setWriting(false); setError(""); }} className={`${button("line")} ${size}`}>Cancel</button>
        </form>
      ) : (
        <>
          <button type="button" disabled={saving} onClick={() => answer(true)} className={`${button()} ${size}`}><Icon name="check" size={18} /> Client approved</button>
          <button type="button" disabled={saving} onClick={() => setWriting(true)} className={`${button("line")} ${size}`}><Icon name="undo" size={18} /> Client wants changes</button>
        </>
      )}
      <p role="alert" className="text-small text-red empty:hidden">{error}</p>
    </div>
  );
}
