"use client";

import { useState } from "react";
import { byWork, can } from "@/lib/schedule";
import { save, useApp } from "@/lib/store";
import type { Errand } from "@/lib/types";
import { PersonSelect } from "../account/person-select";
import { Icon } from "../ui/icon";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";

/** Adds a to-do, or changes `errand`. Only those who assign work see the list of people. */
export function ErrandForm({ errand, onSaved }: { errand?: Errand; onSaved: (who: string) => void }) {
  const { me, users } = useApp();
  const [who, setWho] = useState(errand ? errand.who ?? "" : me.id);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, values = new FormData(form);
    const fields = { text: String(values.get("text")).trim(), who: who || null, due: String(values.get("due")) || null };
    setSaving(true);
    const result = await save(errand ? { do: "editErrand", id: errand.id, errand: fields } : { do: "addErrand", errand: fields });
    setSaving(false);
    setError(result.error ?? "");
    if (result.error) return;
    // The person stays, because lists for someone are typed in one go.
    form.reset();
    onSaved(who);
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Labelled label="To-do"><input name="text" required maxLength={200} defaultValue={errand?.text} autoComplete="off" placeholder="Buy batteries" className={field} /></Labelled>
      {can(me, "tasks") && (
        <Labelled label="Who does it">
          <PersonSelect role="helper" people={[...users].sort(byWork)} value={who} onPick={setWho}><option value="">Nobody yet</option></PersonSelect>
        </Labelled>
      )}
      <Labelled label="Due date (optional)"><input name="due" type="date" defaultValue={errand?.due} className={field} /></Labelled>
      <p role="alert" className="text-small text-red empty:hidden">{error}</p>
      <button disabled={saving} className={button()}><Icon name={errand ? "check" : "plus"} size={20} /> {saving ? "Saving" : errand ? "Save" : "Add to-do"}</button>
    </form>
  );
}
