"use client";

import { useState } from "react";
import { save } from "@/lib/store";
import type { Change } from "@/lib/server/input";
import type { Shoot, Stage } from "@/lib/types";
import { Dialog } from "../ui/dialog";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";

/** Adds a stage, or renames, moves and removes `stage`. */
export function StageDialog({ shoot, stage, onClose }: { shoot: Shoot; stage?: Stage; onClose: () => void }) {
  const [error, setError] = useState("");
  const at = shoot.stages.findIndex((s) => s.id === stage?.id);
  const run = async (change: Change, close = true) => {
    const result = await save(change);
    setError(result.error ?? "");
    if (!result.error && close) onClose();
  };
  // The finished stage always comes last, so nothing moves past it.
  const left = at > 0 && !stage?.done ? shoot.stages[at - 1] : undefined;
  const right = at >= 0 && !stage?.done && !shoot.stages[at + 1]?.done ? shoot.stages[at + 2] : undefined;
  const move = (before: Stage) => run({ do: "moveStage", id: shoot.id, stage: stage!.id, before: before.id }, false);

  return (
    <Dialog title={stage ? "Edit stage" : "New stage"} onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const name = String(new FormData(e.currentTarget).get("name"));
          run(stage ? { do: "renameStage", id: shoot.id, stage: stage.id, name } : { do: "addStage", id: shoot.id, name });
        }}
      >
        <Labelled label="Name"><input name="name" required maxLength={40} autoFocus={!stage} autoComplete="off" defaultValue={stage?.name} placeholder="Client review" className={field} /></Labelled>
        <p role="alert" className="text-small text-alert empty:hidden">{error}</p>
        <button className={`${button()} w-full`}>{stage ? "Save name" : "Add stage"}</button>
        {stage && !stage.done && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={!left} onClick={() => move(left!)} className={button("line")}>Move left</button>
            <button type="button" disabled={!right} onClick={() => move(right!)} className={button("line")}>Move right</button>
            <button type="button" onClick={() => run({ do: "deleteStage", id: shoot.id, stage: stage.id })} className={`${button("line")} col-span-2 text-alert`}>Remove stage</button>
          </div>
        )}
      </form>
    </Dialog>
  );
}
