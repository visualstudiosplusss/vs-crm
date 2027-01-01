"use client";

import { useState } from "react";
import { approvesLeave, plansLeave } from "@/lib/leave";
import { byWork } from "@/lib/schedule";
import { save, useApp } from "@/lib/store";
import { PersonSelect } from "../account/person-select";
import { Icon } from "../ui/icon";
import { Labelled } from "../ui/labelled";
import { Segmented } from "../ui/segmented";
import { button, field } from "../ui/styles";

/** Adds leave: whole days, or a few hours of one day. */
export function LeaveForm({ onSaved }: { onSaved: () => void }) {
  const { me, users, today } = useApp();
  const [who, setWho] = useState(me.id);
  const [kind, setKind] = useState<"full" | "short">("full");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const short = kind === "short";

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setSaving(true);
    const result = await save({ do: "addLeave", leave: { who, from, to: short ? from : to, start: short ? String(values.get("start")) : null, end: short ? String(values.get("end")) : null } });
    setSaving(false);
    setError(result.error ?? "");
    if (!result.error) onSaved();
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Segmented label="Kind of leave" value={kind} onChange={setKind} options={[{ value: "full", label: "Full days" }, { value: "short", label: "Short leave" }]} />
      {plansLeave(me) && <Labelled label="Who"><PersonSelect role="helper" people={[...users].sort(byWork)} value={who} onPick={setWho}>{null}</PersonSelect></Labelled>}
      <div className="grid grid-cols-2 gap-4">
        <div className={short ? "col-span-2" : ""}>
          <Labelled label={short ? "Day" : "First day"}><input type="date" required value={from} onChange={(e) => { setFrom(e.target.value); if (to < e.target.value) setTo(e.target.value); }} className={field} /></Labelled>
        </div>
        {!short && <Labelled label="Last day"><input type="date" required min={from} value={to} onChange={(e) => setTo(e.target.value)} className={field} /></Labelled>}
        {short && <><Labelled label="From"><input name="start" type="time" required defaultValue="09:00" className={field} /></Labelled><Labelled label="Until"><input name="end" type="time" required defaultValue="11:00" className={field} /></Labelled></>}
      </div>
      <p role="alert" className="text-small text-red empty:hidden">{error}</p>
      <button disabled={saving} className={button()}><Icon name="plus" size={20} /> {saving ? "Saving" : approvesLeave(me) ? "Add leave" : "Ask for leave"}</button>
      {!approvesLeave(me) && <p className="text-small text-mute">It stays pending until a project manager or admin approves it.</p>}
    </form>
  );
}
