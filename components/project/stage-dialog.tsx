"use client";

import { useState } from "react";
import { columnsOf } from "@/lib/projects";
import { save } from "@/lib/store";
import { stageBeside } from "@/lib/tasks";
import type { Change } from "@/lib/server/input";
import type { Project, Stage } from "@/lib/types";
import { Dialog } from "../ui/dialog";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";

/** Adds a stage, or renames, moves and removes `stage`. */
export function StageDialog({ project, stage, onClose }: { project: Project; stage?: Stage; onClose: () => void }) {
  const [error, setError] = useState("");
  const columns = columnsOf(project);
  const at = columns.indexOf(stage?.id ?? "");
  const run = async (change: Change, close = true) => {
    const result = await save(change);
    setError(result.error ?? "");
    if (!result.error && close) onClose();
  };
  // The finished stage always comes last, so nothing moves past it.
  const left = at > 0 && !stage?.done ? columns[at - 1] : undefined;
  const right = at >= 0 && !stage?.done && at + 2 < columns.length ? columns[at + 2] : undefined;
  const move = (before: string) => run({ do: "moveColumn", id: project.id, column: stage!.id, before } as Change, false);

  const remove = () => {
    const count = project.tasks.filter((task) => task.stage === stage!.id).length, beside = stageBeside(project, stage!);
    if (!count || !beside || confirm(`Remove ${stage!.name}? Its ${count === 1 ? "task moves" : `${count} tasks move`} to ${beside.name}.`)) run({ do: "deleteStage", id: project.id, stage: stage!.id });
  };

  return (
    <Dialog title={stage ? "Edit stage" : "New stage"} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget), name = String(data.get("name")), review = data.has("review"), locked = data.has("locked");
          run(stage ? { do: "editStage", id: project.id, stage: stage.id, name, review, locked } : { do: "addStage", id: project.id, name, review, locked });
        }}
      >
        <Labelled label="Name"><input name="name" required maxLength={40} autoFocus={!stage} autoComplete="off" defaultValue={stage?.name} placeholder="Client review" className={field} /></Labelled>
        <div>
        {!stage?.done && <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="review" defaultChecked={stage?.review} className="size-5 accent-ink" /> The client reviews here</label>}
          <label className="flex min-h-11 items-start gap-3 py-2.5"><input type="checkbox" name="locked" defaultChecked={stage?.locked} className="mt-0.5 size-5 shrink-0 accent-ink" /><span>Only project managers move tasks here<span className="block text-small text-mute">Others can&apos;t drag their tasks in or out of this stage. Admins can.</span></span></label>
        </div>
        <p role="alert" className="text-small text-red empty:hidden">{error}</p>
        <button className={`${button()} w-full`}>{stage ? "Save" : "Add stage"}</button>
        {stage && !stage.done && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={!left} onClick={() => move(left!)} className={button("line")}>Move left</button>
            <button type="button" disabled={!right} onClick={() => move(right!)} className={button("line")}>Move right</button>
            <button type="button" onClick={remove} className={`${button("line")} col-span-2 text-red`}>Remove stage</button>
          </div>
        )}
      </form>
    </Dialog>
  );
}
