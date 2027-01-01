"use client";

import { useState } from "react";
import { save } from "@/lib/store";
import type { SpaceSetup, Template } from "@/lib/types";
import { Dialog } from "../ui/dialog";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";
import { SetupFields, setupProblem } from "./setup-fields";

/** Saves a setup with a name to start other projects from, or changes `template`. */
export function TemplateDialog({ template, setup: first, onSaved, onClose }: { template?: Template; setup: SpaceSetup; onSaved?: (setup: SpaceSetup) => void; onClose: () => void }) {
  const [setup, setSetup] = useState(first);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  async function run(change: Parameters<typeof save>[0]) {
    setSaving(true);
    const result = await save(change);
    setSaving(false);
    if (result.error !== undefined) return setError(result.error);
    if (change.do !== "removeTemplate") onSaved?.(setup);
    onClose();
  }
  return (
    <Dialog title={template ? "Edit template" : "Save as template"} onClose={onClose}>
      <form className="grid gap-6" onSubmit={(e) => {
        e.preventDefault();
        const name = String(new FormData(e.currentTarget).get("name")).trim(), problem = name ? setupProblem(setup) : "Give it a name.";
        if (problem) setError(problem);
        else run(template ? { do: "editTemplate", id: template.id, name, setup } : { do: "addTemplate", name, setup });
      }}>
        <Labelled label="Name"><input name="name" required maxLength={40} autoFocus={!template} autoComplete="off" defaultValue={template?.name} placeholder="Online shop" className={field} /></Labelled>
        <SetupFields setup={setup} onChange={setSetup} starts={false} deliver />
        <div className="grid gap-3">
          <p role="alert" className="text-small text-red empty:hidden">{error}</p>
          <button disabled={saving} className={`${button()} w-full`}>{saving ? "Saving" : "Save template"}</button>
          {template && <button type="button" disabled={saving} onClick={() => { if (confirm(`Remove the template ${template.name}?`)) run({ do: "removeTemplate", id: template.id }); }} className={`${button("line")} w-full text-red`}>Remove template</button>}
          {template && <p className="text-small text-mute">Projects and spaces that started from it stay as they are.</p>}
        </div>
      </form>
    </Dialog>
  );
}
