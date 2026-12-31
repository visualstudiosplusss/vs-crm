"use client";

import { useState } from "react";
import { canEditErrand, canTickErrand } from "@/lib/errands";
import { tap, useApp } from "@/lib/store";
import { shortDay } from "@/lib/tasks";
import type { Errand } from "@/lib/types";
import { Dialog } from "../ui/dialog";
import { IconButton } from "../ui/icon-button";
import { button, list } from "../ui/styles";
import { Tick } from "../ui/tick";
import { ErrandForm } from "./errand-form";

/** To-dos to tick off, with when they are due and who gave them. */
export function ErrandList({ errands }: { errands: Errand[] }) {
  const { me, everyone, today } = useApp();
  const [editing, setEditing] = useState<Errand>();
  const close = () => setEditing(undefined);
  return (
    <>
      <ul className={list}>
        {errands.map((errand) => {
          const late = !errand.done && errand.due && errand.due < today;
          const when = errand.done ? `Done ${shortDay(errand.done)}` : errand.due && (errand.due === today ? "Today" : `${late ? "Late, was due" : "Due"} ${shortDay(errand.due)}`);
          const from = errand.by !== errand.who && `from ${errand.by === me.id ? "you" : everyone.find((user) => user.id === errand.by)?.name}`;
          return (
            <li key={errand.id} className="flex items-center gap-2 py-1">
              <div className="min-w-0 flex-1">
                <Tick checked={!!errand.done} disabled={!canTickErrand(me, errand)} onChange={() => tap({ do: "tickErrand", id: errand.id, done: !errand.done })}>
                  <span className="min-w-0 py-1">
                    <span className={`block break-words ${errand.done ? "text-mute line-through" : "font-medium"}`}>{errand.text}</span>
                    {(when || from) && <span className="block text-small text-mute"><span className={late ? "font-medium text-red-deep" : ""}>{when}</span>{when && from && ", "}{from}</span>}
                  </span>
                </Tick>
              </div>
              {canEditErrand(me, errand) && <IconButton icon="edit" label={`Change ${errand.text}`} onClick={() => setEditing(errand)} />}
            </li>
          );
        })}
      </ul>
      {editing && (
        <Dialog title="Change to-do" onClose={close}>
          <ErrandForm errand={editing} onSaved={close} />
          <button type="button" onClick={() => { if (confirm(`Delete "${editing.text}"?`)) { tap({ do: "deleteErrand", id: editing.id }); close(); } }} className={`${button("line")} mt-3 w-full text-red`}>Delete</button>
        </Dialog>
      )}
    </>
  );
}
