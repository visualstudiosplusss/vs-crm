"use client";

import { useState } from "react";
import { save, tap, useApp } from "@/lib/store";
import type { Work } from "@/lib/types";
import { Dialog } from "../ui/dialog";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { Labelled } from "../ui/labelled";
import { Section } from "../ui/section";
import { button, field, list } from "../ui/styles";

/** Kinds of work an admin added to the standard ones. */
export function WorksSection() {
  const { works } = useApp();
  const [open, setOpen] = useState<Work | "new">();
  const remove = (work: Work) => {
    if (confirm(`Remove ${work.name}? It is no longer offered. Shoots that have someone for it keep them.`)) tap({ do: "removeWork", id: work.id });
  };
  return (
    <Section title="Kinds of work" count={works.length}>
      {works.length ? (
        <ul className={list}>
          {works.map((work) => (
            <li key={work.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0 flex-1 truncate font-medium">{work.name}</span>
              <IconButton icon="edit" label={`Rename ${work.name}`} onClick={() => setOpen(work)} />
              <IconButton icon="trash" label={`Remove ${work.name}`} onClick={() => remove(work)} />
            </li>
          ))}
        </ul>
      ) : <Empty>Add what your team does besides creative, camera, assist and editing, like Sound or Drone.</Empty>}
      <button type="button" onClick={() => setOpen("new")} className={`${button("line")} mt-4 w-full`}>New kind of work</button>
      {open && <WorkDialog work={open === "new" ? undefined : open} onClose={() => setOpen(undefined)} />}
    </Section>
  );
}

/** Adds a kind of work, or renames one. */
export function WorkDialog({ work, onClose, onSaved }: { work?: Work; onClose: () => void; onSaved?: (id: string) => void }) {
  const [error, setError] = useState("");

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    const result = await save(work ? { do: "editWork", id: work.id, name } : { do: "addWork", name });
    if (result.error !== undefined) return setError(result.error);
    onSaved?.(result.id);
    onClose();
  }

  return (
    <Dialog title={work ? "Rename work" : "New kind of work"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Labelled label="Name"><input name="name" required maxLength={40} autoComplete="off" defaultValue={work?.name} placeholder="Sound" className={field} /></Labelled>
        {!work && <p className="text-small text-mute">It gets its own optional place on every shoot, and you can choose it for roles and people.</p>}
        <p role="alert" className="text-small text-red empty:hidden">{error}</p>
        <button className={`${button()} w-full`}>{work ? "Save" : "Add"}</button>
      </form>
    </Dialog>
  );
}
