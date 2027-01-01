"use client";

import { useState } from "react";
import { canFinishStep, stepBefore, stepName } from "@/lib/projects";
import { can } from "@/lib/schedule";
import { save, tap, useApp } from "@/lib/store";
import { shortDay } from "@/lib/tasks";
import type { Project } from "@/lib/types";
import { FinishStep } from "./finish-step";
import { Icon } from "../ui/icon";
import { button, chip, field } from "../ui/styles";

/** Where the project is, and the one thing that takes it further. */
export function ProjectSteps({ project }: { project: Project }) {
  const { me, everyone: users } = useApp();
  const steps = [...project.steps, "published" as const];
  const at = steps.indexOf(project.step);
  const back = can(me, "projects", project.space) && !project.archived && stepBefore(project);

  return (
    <section aria-label={`Step: ${stepName(project, project.step)}`} className="rounded-block pane p-4 sm:px-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <ol className={`min-w-60 flex-1 gap-1 sm:gap-2 ${steps.length > 5 ? "grid grid-cols-[repeat(auto-fit,minmax(5rem,1fr))] gap-y-3!" : "flex"}`}>
        {steps.map((step, i) => (
          <li key={step} aria-current={i === at ? "step" : undefined} className="min-w-0 flex-1">
            <span className={`block h-1.5 rounded-full ${i < at || project.step === "published" ? "bg-ink" : i === at ? "bg-blue-deep" : "bg-well"}`} />
            <span className={`mt-2 block text-tiny break-words sm:text-small ${i === at ? "font-medium" : "text-mute"}`}>{stepName(project, step)}</span>
          </li>
        ))}
      </ol>
      {back && <button type="button" onClick={() => tap({ do: "stepBack", id: project.id, step: project.step })} className={`${chip} gap-2`}><Icon name="undo" size={16} /> Back to {stepName(project, back)}</button>}
      </div>
      {project.step === "approval" && canFinishStep(me, project) && <ReviewForm project={project} />}
      <FinishStep project={project} />
      {project.reviews.length > 0 && (
        <div className="mt-4 border-t border-line pt-4">
          <h3 className="font-medium">What the client said</h3>
          <ul>
            {project.reviews.toReversed().map(({ id, by, at: when, approved, text }) => (
              <li key={id} className="pt-4">
                <p className="text-small"><span className={`mr-2 rounded-full px-2 py-1 text-tiny font-medium ${approved ? "bg-green" : "bg-ink text-white"}`}>{approved ? "Approved" : "Changes"}</span><span className="text-mute">{shortDay(when.slice(0, 10))}, noted by {users.find((user) => user.id === by)?.name}</span></p>
                {text && <p className="mt-2 max-w-prose break-words whitespace-pre-line">{text}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function ReviewForm({ project }: { project: Project }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const answer = async (approved: boolean) => {
    if (!approved && !text.trim()) return setError("Write down what the client wants changed.");
    setSaving(true);
    const result = await save({ do: "reviewProposal", id: project.id, approved, text: text.trim() });
    setSaving(false);
    setError(result.error ?? "");
  };
  return (
    <div className="mt-4">
      <label className="block text-small font-medium" htmlFor="answer">What did the client say?</label>
      <textarea id="answer" rows={3} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Corrections, or leave empty when all is fine" className={`${field} mt-2`} />
      <p role="alert" className="mt-2 text-small text-red empty:hidden">{error}</p>
      <div className="mt-4 grid gap-2 sm:flex">
        <button disabled={saving} onClick={() => answer(true)} className={button()}><Icon name="check" size={20} /> Client approved</button>
        <button disabled={saving} onClick={() => answer(false)} className={button("line")}><Icon name="undo" size={20} /> Client wants changes</button>
      </div>
    </div>
  );
}
