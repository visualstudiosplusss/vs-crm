"use client";

import { useState } from "react";
import { canFinishStep, nextStep, STEP_NAMES, stepNeeds } from "@/lib/projects";
import { byWork, canManage, titleOf } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import type { Project } from "@/lib/types";
import { Icon } from "../ui/icon";
import { button, field } from "../ui/styles";

/** The one button that takes the project further. When the edit starts, the cards nobody has yet go to an editor. */
export function FinishStep({ project, short }: { project: Project; /** For on the board, where the columns already say what is next. */ short?: boolean }) {
  const { me, users, shoots, today } = useApp();
  const [editor, setEditor] = useState("");
  // The client's answer is written down on the project page.
  if (!canFinishStep(me, project) || project.step === "published" || project.step === "approval") return null;
  const next = nextStep(project);
  const needs = stepNeeds(project, shoots, today);
  if (needs) return short ? null : <p className="mt-4 text-small text-mute">Next step: {STEP_NAMES[next]}. {needs}</p>;

  const free = next === "editing" && canManage(me) ? project.tasks.filter((task) => !task.assignee).length : 0;
  return (
    <form onSubmit={(e) => { e.preventDefault(); tap({ do: "finishStep", id: project.id, step: project.step, ...(free && editor !== "each" && { editor }) }); }} className={short ? "mt-2 grid gap-2" : "mt-4 grid gap-2 sm:flex sm:items-end"}>
      {free > 0 && (
        <label className="block sm:min-w-64">
          <span className="mb-2 block text-small font-medium">Who edits?</span>
          <select required value={editor} onChange={(e) => setEditor(e.target.value)} className={field}>
            <option value="" disabled>Choose the editor</option>
            {[...users].sort(byWork).map((user) => <option key={user.id} value={user.id}>{user.name}, {titleOf(user).toLowerCase()}</option>)}
            <option value="each">I assign each task myself</option>
          </select>
        </label>
      )}
      <button className={`${button()} ${short ? "w-full" : "w-full sm:w-auto"}`}><Icon name="check" size={20} /> {{ proposal: "Go to proposal", approval: "Send to client", shooting: "Go to shooting", editing: "Start editing", published: "Publish" }[next]}</button>
    </form>
  );
}
