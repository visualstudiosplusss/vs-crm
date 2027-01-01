"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { setupOf } from "@/lib/projects";
import { can, does } from "@/lib/schedule";
import { save, useApp } from "@/lib/store";
import type { Project, SpaceSetup, Template } from "@/lib/types";
import { PersonSelect } from "../account/person-select";
import { SetupFields, setupProblem } from "./setup-fields";
import { TemplateDialog } from "./template-dialog";
import { FloatingAction } from "../ui/floating-action";
import { Icon } from "../ui/icon";
import { Labelled } from "../ui/labelled";
import { Tick } from "../ui/tick";
import { Section } from "../ui/section";
import { Suggest } from "../ui/suggest";
import { button, field, modules } from "../ui/styles";

const FIELDS = ["name", "client", "space", "scope", "creative"] as const;

/** Starts a project, or edits one. Its setup decides which steps and board columns it gets. */
export function ProjectForm({ project, space }: { project?: Project; /** The space a new project starts in. */ space?: string }) {
  const { me, users, spaces: all, projects } = useApp();
  const spaces = all.filter(({ id }) => can(me, "projects", id));
  const router = useRouter();
  const [creative, setCreative] = useState(project?.creative ?? "");
  const [inside, setInside] = useState(spaces.find(({ id }) => id === (project?.space ?? space))?.id ?? spaces[0]?.id);
  const usual = (id?: string) => setupOf(spaces.find((s) => s.id === id));
  const [setup, setSetup] = useState<SpaceSetup>(project ? { ...usual(), steps: project.steps, names: project.names ?? {} } : usual(inside));
  // Whoever changed something keeps it when they pick another space.
  const [touched, setTouched] = useState(false);
  // Another setup from outside fills the boxes anew.
  const [filled, setFilled] = useState(0);
  const [saves, setSaves] = useState<{ template?: Template }>();
  const { steps, names, deliver: kinds } = setup;
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const values = new FormData(event.currentTarget);
    const text = (key: string) => String(values.get(key) ?? "").trim();
    const fields = { name: text("name"), client: text("client"), space: text("space"), scope: text("scope"), creative: text("creative") || null, steps, names: Object.fromEntries(Object.entries(names).map(([step, name]) => [step, name.trim()])) };
    if (!fields.name || !fields.client) return setError("Fill in the name and the client.");
    const problem = setupProblem(setup);
    if (problem) return setError(problem);
    const deliver = [
      ...kinds.flatMap((one) => Array.from({ length: counts[one] ?? 0 }, (_, i) => (counts[one] === 1 ? one : `${one} ${i + 1}`))),
      ...text("other").split(",").map((name) => name.trim()).filter(Boolean),
    ];
    setSaving(true);
    const changed = project && Object.fromEntries([...FIELDS, "steps" as const, "names" as const].filter((key) => JSON.stringify(fields[key]) !== JSON.stringify(project[key] ?? null)).map((key) => [key, fields[key]]));
    const result = await save(project ? { do: "editProject", id: project.id, project: changed! } : { do: "createProject", project: fields, columns: setup.columns, deliver });
    setSaving(false);
    if (result.error !== undefined) return setError(result.error);
    router.push(`/projects/${result.id}`);
  }

  return (
    <>
    <form onSubmit={submit}>
      <div className={modules}>
        <Section title="Project">
          <div className="space-y-4">
            <Labelled label="Name"><input name="name" required maxLength={120} defaultValue={project?.name} autoComplete="off" placeholder="Spring launch" className={field} /></Labelled>
            <Labelled label="Client">
              <Suggest name="client" required maxLength={120} defaultValue={project?.client} options={[...new Set(projects.map((p) => p.client))].sort()} />
            </Labelled>
            <Labelled label="Space"><select name="space" value={inside} onChange={(e) => { setInside(e.target.value); if (!project && !touched) { setSetup(usual(e.target.value)); setFilled(filled + 1); setCounts({}); } }} className={field}>{spaces.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}</select></Labelled>
            <Labelled label="Who writes the proposal">
              <PersonSelect name="creative" role="creative" people={[...users].sort((a, b) => Number(does(b, "creative")) - Number(does(a, "creative")))} value={creative} onPick={setCreative}><option value="">Nobody yet</option></PersonSelect>
            </Labelled>
          </div>
        </Section>
        <Section title={project ? "Steps" : "How it goes"}>
          <SetupFields key={filled} setup={setup} board={!project} onTemplate={(template) => setSaves({ template })} onChange={(next) => { setSetup(next); setTouched(true); if (next.deliver !== kinds) setCounts({}); }} />
        </Section>
        <Section title="What is it about?">
          <div className="grid gap-6 sm:grid-cols-2">
            {!project && (
              <fieldset className="sm:col-span-2">
                <legend className="mb-2 text-small font-medium">What we deliver</legend>
                <div className="grid gap-x-6 sm:grid-cols-2">
                  {kinds.map((one) => (
                    <div key={one} className="flex items-center gap-2">
                      <div className="flex-1"><Tick checked={!!counts[one]} onChange={() => setCounts({ ...counts, [one]: counts[one] ? 0 : 1 })}>{one}</Tick></div>
                      {!!counts[one] && <input type="number" min={1} max={20} aria-label={`How many: ${one}`} value={counts[one]} onChange={(e) => setCounts({ ...counts, [one]: Math.min(20, Math.max(1, Math.trunc(Number(e.target.value)) || 1)) })} onFocus={(e) => e.target.select()} className={`${field} w-20!`} />}
                    </div>
                  ))}
                </div>
                <div className="mt-2"><Labelled label={kinds.length ? "Something else (optional)" : "Names, with commas between (optional)"}><input name="other" maxLength={400} autoComplete="off" placeholder="First thing, second thing" className={field} /></Labelled></div>
                <p className="mt-2 text-small text-mute">Each one becomes a task, with its own person and due date.</p>
              </fieldset>
            )}
            <div className="sm:col-span-2"><Labelled label="Brief (optional)"><textarea name="scope" rows={5} maxLength={20000} defaultValue={project?.scope} placeholder="What the client asked for" className={field} /></Labelled></div>
            {project && <p className="text-small text-mute sm:col-span-2">Add or remove tasks and columns on the board.</p>}
          </div>
        </Section>
      </div>
      <FloatingAction>
        <p role="alert" className="mb-2 rounded-block bg-white p-4 text-red empty:hidden">{error && <span key={error} className="shake block">{error}</span>}</p>
        <button disabled={saving} className={`${button()} w-full`}><Icon name={project ? "check" : "plus"} size={20} /> {saving ? "Saving" : project ? "Save changes" : "Start project"}</button>
      </FloatingAction>
    </form>
    {saves && <TemplateDialog {...saves} setup={setup} onSaved={(next) => { setSetup(next); setTouched(true); setFilled(filled + 1); if (next.deliver.join() !== kinds.join()) setCounts({}); }} onClose={() => setSaves(undefined)} />}
    </>
  );
}
