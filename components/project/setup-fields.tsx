"use client";

import { useState } from "react";
import { stepName, STEPS } from "@/lib/projects";
import { useApp } from "@/lib/store";
import type { KnownStep, SpaceSetup, Template } from "@/lib/types";
import { Icon } from "../ui/icon";
import { NameList, type Row } from "../ui/name-list";
import { chip } from "../ui/styles";

/** Steps the app helps with. All others are ticked off by hand. */
const READY: Record<KnownStep, { name: string; note: string }> = {
  proposal: { name: "Proposal", note: "Write it, or add a PDF" }, approval: { name: "Client approval", note: "Note what the client says" },
  shooting: { name: "Shooting", note: "Book days, crew and kit" }, editing: { name: "Work", note: "Done when all tasks are" },
};
const newId = () => `own-${crypto.randomUUID().slice(0, 8)}` as const;
/** Two setups that say the same, whether a usual name is written out or not. */
const text = (setup: SpaceSetup) => JSON.stringify([setup.steps, [...setup.steps, "published" as const].map((step) => stepName(setup, step)), setup.columns, setup.deliver]);

/** A list that is only names. */
function Names({ label, value, add, least, onChange }: { label: string; value: string[]; add: string; least?: number; onChange: (names: string[]) => void }) {
  const [rows, setRows] = useState<Row[]>(() => value.map((name) => ({ id: newId(), name })));
  return <NameList label={label} rows={rows} add={add} least={least} onAdd={() => ({ id: newId(), name: "" })} onChange={(next) => { setRows(next); onChange(next.map((row) => row.name.trim()).filter(Boolean)); }} />;
}

/** How a project goes: start from a template, then change anything. `board` is off for a project that has its board already. */
export function SetupFields({ setup, onChange, board = true, starts = board, deliver, onTemplate }: { setup: SpaceSetup; onChange: (setup: SpaceSetup) => void; board?: boolean; /** Offers the templates to start from. */ starts?: boolean; /** Saves the setup as a template, or opens the one it is. */ onTemplate?: (template?: Template) => void; /** Also asks what can be delivered. */ deliver?: boolean }) {
  const { templates } = useApp();
  const own = templates.find((template) => text(setup) === text(template.setup));
  // Another start fills the lists anew.
  const [start, setStart] = useState(0);
  const { steps, names } = setup;
  const put = (rows: Row[]) => onChange({ ...setup, steps: rows.map((row) => row.id as SpaceSetup["steps"][number]), names: { ...Object.fromEntries(rows.map((row) => [row.id, row.name])), ...(names.published !== undefined && { published: names.published }) } });
  const rows = steps.map((step) => ({ id: step, name: stepName(setup, step), note: READY[step as KnownStep]?.note }));
  const left = STEPS.filter((step) => !steps.includes(step));
  return (
    <div className="grid gap-6">
      {starts && (
        <div role="group" aria-label="Start from" className="flex flex-wrap gap-2">
          {templates.map((kind) => (
            <button key={kind.id} type="button" aria-pressed={kind === own} onClick={() => { onChange(kind.setup); setStart(start + 1); }} className={`${chip} text-mute aria-pressed:bg-none! aria-pressed:bg-blue-soft! aria-pressed:font-extrabold aria-pressed:text-ink`}>{kind.name}</button>
          ))}
          {onTemplate && <button type="button" onClick={() => onTemplate(own)} className="flex min-h-11 items-center gap-1.5 px-2 text-small font-bold text-blue-deep hover:underline"><Icon name={own ? "edit" : "plus"} size={16} /> {own ? "Edit template" : "Save as template"}</button>}
        </div>
      )}
      <NameList key={`s${start}`} label="Steps" add="Add step" least={1} rows={rows} onChange={put} onAdd={() => ({ id: newId(), name: "" })}
        more={left.length > 0 && (
          <details className="group relative" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}>
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1 text-small font-bold text-mute hover:text-ink [&::-webkit-details-marker]:hidden">Ready-made <span className="rotate-90"><Icon name="next" size={14} /></span></summary>
            {/* Pressing must not take the focus away first, or it closes before the click. */}
            <ul onMouseDown={(e) => e.preventDefault()} className="absolute top-full right-0 z-30 w-60 rounded-2xl glass-card p-2">
              {left.map((step) => (
                <li key={step}><button type="button" onClick={(e) => { e.currentTarget.closest("details")!.open = false; put([...rows, { id: step, name: READY[step].name }]); }} className="w-full rounded-xl px-3 py-2 text-left hover:bg-ground"><span className="block text-small font-medium">{READY[step].name}</span><span className="block text-tiny text-mute">{READY[step].note}</span></button></li>
              ))}
            </ul>
          </details>
        )}
        end={<><span className="grid w-5 shrink-0 place-items-center text-green-deep"><Icon name="check" size={18} /></span><span className="min-w-0 flex-1 pl-1"><input aria-label="Name of the end" maxLength={40} autoComplete="off" value={stepName(setup, "published")} onChange={(e) => onChange({ ...setup, names: { ...names, published: e.target.value } })} className="min-h-11 w-full min-w-0 bg-transparent text-base outline-none" /><span className="-mt-2 block pb-2 text-tiny text-mute">The end, always last</span></span></>} />
      {board && (
        <div>
          <Names key={`c${start}`} label="Columns on the board" add="Add column" least={2} value={setup.columns} onChange={(columns) => onChange({ ...setup, columns })} />
          <p className="mt-1 text-small text-mute">Tasks start in the first one, and are finished in the last.</p>
        </div>
      )}
      {deliver && <Names key={`d${start}`} label="What you deliver" add="Add one" value={setup.deliver} onChange={(list) => onChange({ ...setup, deliver: list })} />}
    </div>
  );
}

/** What is wrong with a setup, or nothing. */
export function setupProblem(setup: SpaceSetup): string {
  const { steps, columns, deliver } = setup;
  const names = [...steps, "published" as const].map((step) => stepName(setup, step).trim());
  const twice = (list: string[]) => list.find((name, i) => list.findIndex((other) => other.toLowerCase() === name.toLowerCase()) < i);
  const double = twice(names) ?? twice(columns) ?? twice(deliver);
  return !steps.length ? "Add at least one step."
    : names.some((name) => !name) ? "Give every step a name."
    : columns.length < 2 ? "The board needs at least two columns."
    : double ? `${double} is there twice.`
    : Math.max(steps.length, columns.length, deliver.length) > 20 ? "Each list can have up to 20." : "";
}
