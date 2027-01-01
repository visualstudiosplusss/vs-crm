"use client";

import { useState } from "react";
import type { Change } from "@/lib/server/input";
import { setupOf } from "@/lib/projects";
import { save, useApp } from "@/lib/store";
import type { Space, SpaceSetup } from "@/lib/types";
import { SpaceMembers } from "../account/space-members";
import { Dialog } from "../ui/dialog";
import { Labelled } from "../ui/labelled";
import { SetupFields, setupProblem } from "./setup-fields";
import { button, field } from "../ui/styles";

/** Adds a space, or renames and removes `space`. Admins also say who belongs to it. */
export function SpaceDialog({ space: old, onClose }: { space?: Space; onClose: () => void }) {
  const { me, spaces } = useApp();
  const [made, setMade] = useState<string>();
  const space = spaces.find(({ id }) => id === (made ?? old?.id));
  const [error, setError] = useState("");
  const run = async (change: Change) => {
    const result = await save(change);
    setError(result.error ?? "");
    // Goes on to how its projects go and, for admins, who is in it.
    if (!result.error && change.do === "addSpace" && "id" in result) setMade(result.id);
    else if (!result.error) onClose();
  };
  return (
    <Dialog title={space ? "Edit space" : "New space"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const name = String(new FormData(e.currentTarget).get("name"));
        run(space ? { do: "renameSpace", id: space.id, name } : { do: "addSpace", name });
      }}>
        <Labelled label="Name"><input key={space?.id} name="name" required maxLength={40} autoFocus={!space} autoComplete="off" defaultValue={space?.name} placeholder="Commercials" className={field} /></Labelled>
        <p role="alert" className="text-small text-red empty:hidden">{error}</p>
        <button className={`${button()} w-full`}>{space ? "Save name" : "Add space"}</button>
        {space && <button type="button" onClick={() => run({ do: "deleteSpace", id: space.id })} className={`${button("line")} w-full text-red`}>Remove space</button>}
      </form>
      {space && <SpaceStart key={space.id} space={space} />}
      {space && me.role === "admin" && <div className="mt-6"><SpaceMembers space={space} /></div>}
    </Dialog>
  );
}

/** What new projects in this space start with. */
function SpaceStart({ space }: { space: Space }) {
  const [setup, setSetup] = useState<SpaceSetup>(setupOf(space));
  const [message, setMessage] = useState({ text: "", bad: false });
  const [saving, setSaving] = useState(false);
  async function store() {
    const problem = setupProblem(setup);
    if (problem) return setMessage({ text: problem, bad: true });
    setSaving(true);
    const { error } = await save({ do: "setupSpace", id: space.id, setup });
    setSaving(false);
    setMessage(error ? { text: error, bad: true } : { text: "Saved. New projects here start with it.", bad: false });
  }
  return (
    <section className="mt-6 border-t border-line pt-5">
      <h3 className="font-extrabold">New projects start with</h3>
      <p className="mt-1 mb-4 text-small text-mute">Each project can still be different. Projects that are here already stay as they are.</p>
      <SetupFields setup={setup} deliver onChange={(next) => { setSetup(next); setMessage({ text: "", bad: false }); }} />
      <p role="status" className={`mt-4 text-small empty:hidden ${message.bad ? "text-red" : ""}`}>{message.text}</p>
      <button type="button" disabled={saving} onClick={store} className={`${button()} mt-4 w-full`}>{saving ? "Saving" : "Save setup"}</button>
    </section>
  );
}
