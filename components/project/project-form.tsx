"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EDITS, inOrder, STEP_NAMES, STEPS } from "@/lib/projects";
import { does, titleOf } from "@/lib/schedule";
import { save, useApp } from "@/lib/store";
import type { Project, Step } from "@/lib/types";
import { FloatingAction } from "../ui/floating-action";
import { Icon } from "../ui/icon";
import { Labelled } from "../ui/labelled";
import { Section } from "../ui/section";
import { Suggest } from "../ui/suggest";
import { button, field, modules } from "../ui/styles";

/** What a media company delivers, one and many. */
const DELIVER = [["Commercial", "Commercials"], ["Video", "Videos"], ["Reel", "Reels"], ["Photos", "Photos"]] as const;
const FIELDS = ["name", "client", "space", "scope", "creative"] as const;

/** Starts a project, or edits one. The ticks decide which steps and board columns it gets. */
export function ProjectForm({ project }: { project?: Project }) {
  const { users, spaces, projects } = useApp();
  const router = useRouter();
  const [steps, setSteps] = useState<Step[]>(project?.steps ?? [...STEPS]);
  const [edits, setEdits] = useState<(typeof EDITS)[number][]>([...EDITS]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((other) => other !== item) : [...list, item]);

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const values = new FormData(event.currentTarget);
    const text = (key: string) => String(values.get(key) ?? "").trim();
    const fields = { name: text("name"), client: text("client"), space: text("space"), scope: text("scope"), creative: text("creative") || null, steps: inOrder(steps) as (typeof STEPS)[number][] };
    if (!fields.name || !fields.client) return setError("Fill in the name and the client.");
    if (!steps.length) return setError("Tick at least one step.");
    const deliver = [
      ...DELIVER.flatMap(([one]) => Array.from({ length: counts[one] ?? 0 }, (_, i) => (counts[one] === 1 ? one : `${one} ${i + 1}`))),
      ...text("other").split(",").map((name) => name.trim()).filter(Boolean),
    ];
    setSaving(true);
    const changed = project && Object.fromEntries([...FIELDS, "steps" as const].filter((key) => JSON.stringify(fields[key]) !== JSON.stringify(project[key] ?? null)).map((key) => [key, fields[key]]));
    const result = await save(project ? { do: "editProject", id: project.id, project: changed! } : { do: "createProject", project: fields, edits: steps.includes("editing") ? edits : [], deliver });
    setSaving(false);
    if (result.error !== undefined) return setError(result.error);
    router.push(`/projects/${result.id}`);
  }

  return (
    <form onSubmit={submit}>
      <div className={modules}>
        <Section title="Project">
          <div className="space-y-4">
            <Labelled label="Name"><input name="name" required maxLength={120} defaultValue={project?.name} autoComplete="off" placeholder="Spring launch" className={field} /></Labelled>
            <Labelled label="Client">
              <Suggest name="client" required maxLength={120} defaultValue={project?.client} options={[...new Set(projects.map((p) => p.client))].sort()} />
            </Labelled>
            <Labelled label="Space"><select name="space" defaultValue={project?.space ?? spaces[0]?.id} className={field}>{spaces.map((space) => <option key={space.id} value={space.id}>{space.name}</option>)}</select></Labelled>
            <Labelled label="Who writes the proposal">
              <select name="creative" defaultValue={project?.creative ?? ""} className={field}>
                <option value="">Nobody yet</option>
                {[...users].sort((a, b) => Number(does(b, "creative")) - Number(does(a, "creative"))).map((user) => <option key={user.id} value={user.id}>{user.name}, {titleOf(user).toLowerCase()}</option>)}
              </select>
            </Labelled>
          </div>
        </Section>
        <Section title="Project scope" className="xl:col-span-2">
          <div className="grid gap-6 sm:grid-cols-2">
            <fieldset>
              <legend className="mb-2 text-small font-medium">Steps it needs</legend>
              {STEPS.map((step) => <Tick key={step} checked={steps.includes(step)} onChange={() => setSteps(toggle(steps, step))}>{STEP_NAMES[step]}</Tick>)}
            </fieldset>
            {!project && steps.includes("editing") && (
              <fieldset>
                <legend className="mb-2 text-small font-medium">In the edit</legend>
                {EDITS.map((name) => <Tick key={name} checked={edits.includes(name)} onChange={() => setEdits(toggle(edits, name))}>{name}</Tick>)}
              </fieldset>
            )}
            {!project && (
              <fieldset className="sm:col-span-2">
                <legend className="mb-2 text-small font-medium">What we deliver</legend>
                <div className="grid gap-x-6 sm:grid-cols-2">
                  {DELIVER.map(([one, many]) => (
                    <div key={one} className="flex items-center gap-2">
                      <div className="flex-1"><Tick checked={!!counts[one]} onChange={() => setCounts({ ...counts, [one]: counts[one] ? 0 : 1 })}>{many}</Tick></div>
                      {!!counts[one] && <input type="number" min={1} max={20} aria-label={`How many ${many.toLowerCase()}`} value={counts[one]} onChange={(e) => setCounts({ ...counts, [one]: Math.min(20, Math.max(1, Math.trunc(Number(e.target.value)) || 1)) })} onFocus={(e) => e.target.select()} className={`${field} w-20!`} />}
                    </div>
                  ))}
                </div>
                <div className="mt-2"><Labelled label="Something else (optional)"><input name="other" maxLength={400} autoComplete="off" placeholder="Podcast, Documentary" className={field} /></Labelled></div>
                <p className="mt-2 text-small text-mute">Each one becomes a task, with its own editor and due date.</p>
              </fieldset>
            )}
            <div className="sm:col-span-2"><Labelled label="Brief (optional)"><textarea name="scope" rows={5} maxLength={20000} defaultValue={project?.scope} placeholder="What the client asked for" className={field} /></Labelled></div>
            {project && <p className="text-small text-mute sm:col-span-2">Add or remove what you deliver on the board.</p>}
          </div>
        </Section>
      </div>
      <FloatingAction>
        <p role="alert" className="mb-2 rounded-block bg-white p-4 text-red empty:hidden">{error && <span key={error} className="shake block">{error}</span>}</p>
        <button disabled={saving} className={`${button()} w-full`}><Icon name={project ? "check" : "plus"} size={20} /> {saving ? "Saving" : project ? "Save changes" : "Start project"}</button>
      </FloatingAction>
    </form>
  );
}

const Tick = ({ checked, onChange, children }: { checked: boolean; onChange: () => void; children: React.ReactNode }) => (
  <label className="group flex min-h-12 cursor-pointer items-center gap-4">
    <input type="checkbox" checked={checked} onChange={onChange} className="peer sr-only" />
    <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-lg border border-ink text-white peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2">{checked && <Icon name="check" size={16} />}</span>
    {children}
  </label>
);
