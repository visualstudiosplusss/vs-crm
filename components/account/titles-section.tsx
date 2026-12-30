"use client";

import { useState } from "react";
import { RIGHTS, RULES, TITLES } from "@/lib/schedule";
import { save, tap, useApp } from "@/lib/store";
import type { Role, Rule, Title } from "@/lib/types";
import { Dialog } from "../ui/dialog";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { Labelled } from "../ui/labelled";
import { Section } from "../ui/section";
import { button, field, list } from "../ui/styles";
import { Tick } from "../ui/tick";

const ALL = Object.keys(RULES) as Rule[];
const BASES = (Object.keys(TITLES) as Role[]).filter((role) => role !== "admin") as Exclude<Role, "admin">[];

/** Roles an admin made, each with its own rules. */
export function TitlesSection() {
  const { titles } = useApp();
  const [open, setOpen] = useState<Title | "new">();
  return (
    <Section title="Roles and rules" count={titles.length}>
      {titles.length ? (
        <ul className={list}>
          {titles.map((title) => (
            <li key={title.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0 flex-1"><span className="block truncate font-medium">{title.name}</span><span className="block text-small text-mute">{title.rules.length ? `${title.rules.length} of ${ALL.length} rules` : "Own work only"}, works as {TITLES[title.role].toLowerCase()}</span></span>
              <IconButton icon="edit" label={`Change the rules of ${title.name}`} onClick={() => setOpen(title)} />
              <IconButton icon="trash" label={`Remove ${title.name}`} onClick={() => tap({ do: "removeTitle", id: title.id })} />
            </li>
          ))}
        </ul>
      ) : <Empty>Make your own roles, like Photographer or Studio lead, and choose what they may do.</Empty>}
      <button type="button" onClick={() => setOpen("new")} className={`${button("line")} mt-4 w-full`}>New role</button>
      {open && <RoleDialog title={open === "new" ? undefined : open} onClose={() => setOpen(undefined)} />}
    </Section>
  );
}

function RoleDialog({ title, onClose }: { title?: Title; onClose: () => void }) {
  const [base, setBase] = useState<Exclude<Role, "admin">>("creative");
  const [rules, setRules] = useState<Rule[]>(title?.rules ?? RIGHTS.creative);
  const [error, setError] = useState("");

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    const result = await save(title ? { do: "editTitle", id: title.id, name, rules } : { do: "addTitle", name, role: base, rules });
    if (result.error) setError(result.error);
    else onClose();
  }

  return (
    <Dialog title={title ? title.name : "New role"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Labelled label="Name"><input name="name" required maxLength={40} autoComplete="off" defaultValue={title?.name} placeholder="Photographer" className={field} /></Labelled>
        {!title && (
          <Labelled label="Works as">
            <select value={base} onChange={(e) => { const role = e.target.value as typeof base; setBase(role); setRules(RIGHTS[role]); }} className={field}>
              {BASES.map((role) => <option key={role} value={role}>{TITLES[role]}</option>)}
            </select>
          </Labelled>
        )}
        <fieldset>
          <legend className="font-extrabold">What they may do</legend>
          <p className="text-small text-mute">Everyone can always do their own tasks, shoots and proposals.</p>
          <div className="mt-2">{ALL.map((rule) => <Tick key={rule} checked={rules.includes(rule)} onChange={() => setRules(rules.includes(rule) ? rules.filter((r) => r !== rule) : [...rules, rule])}>{RULES[rule]}</Tick>)}</div>
        </fieldset>
        <p role="alert" className="text-small text-red empty:hidden">{error}</p>
        <button className={`${button()} w-full`}>{title ? "Save" : "Add role"}</button>
      </form>
    </Dialog>
  );
}
