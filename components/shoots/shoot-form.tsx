"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { busyPeople, can, dayCount, moveTo, placesOf, takenKit } from "@/lib/schedule";
import { canShoot } from "@/lib/projects";
import { save as send, useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { FloatingAction } from "../ui/floating-action";
import { Icon } from "../ui/icon";
import { Labelled } from "../ui/labelled";
import { Section } from "../ui/section";
import { button, field, modules } from "../ui/styles";
import { CrewPicker } from "./crew-picker";

const FIELDS = ["code", "name", "location", "date", "endDate", "call", "wrap", "crew"] as const;

/** Creates a shoot, or edits one when `shoot.id` is set. `start` fills the form with other values than the saved ones. */
export function ShootForm({ shoot, start = shoot }: { shoot: Shoot; start?: Shoot }) {
  const { me, users, projects, shoots, booked, archive } = useApp();
  const router = useRouter();
  const [draft, setDraft] = useState(start);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const busy = busyPeople(booked, draft.date, draft.endDate, shoot.id);
  const taken = takenKit(booked, draft.date, draft.endDate, shoot.id);
  const lostKit = draft.kit.filter((id) => taken.has(id)).length;
  // Someone picked earlier drops out if the new date clashes for them.
  const crew: Record<string, string> = {};
  for (const role of placesOf(draft)) {
    const user = users.find((u) => u.id === draft.crew[role] && !busy.has(u.id));
    if (user) crew[role] = user.id;
  }

  const started = shoot.logs.at(-1)?.start.slice(0, 10);

  const set = (change: Partial<Shoot>) => {
    setDraft((current) => ({ ...current, ...change }));
    setError("");
  };

  async function save(event: React.SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    const next: Shoot = {
      ...draft,
      code: draft.code.trim().toUpperCase(),
      name: draft.name.trim(),
      location: draft.location.trim(),
      crew,
    };
    if (!next.code || !next.name || !next.location) return setError("Fill in the name, location and code.");
    if ([...shoots, ...archive].some((s) => s.code === next.code && s.id !== shoot.id)) return setError(`${next.code} is already used. Choose another code.`);
    if (next.endDate < next.date) return setError("The last day must be on or after the first day.");
    if (dayCount(next) > 31) return setError("A shoot can last up to 31 days.");
    if (started && next.endDate < started) return setError("The last day cannot be before a day that already has times.");
    // shortcut: planned times stay within one day, add an end date if overnight shoots need planning.
    if (next.wrap <= next.call) return setError("The end time must be after the start time.");
    if (!crew.camera) return setError("Choose a camera person who is free on every day.");
    setSaving(true);
    // Only what this person changed, so an edit made elsewhere in the meantime stays.
    const changed = Object.fromEntries(FIELDS.filter((key) => JSON.stringify(next[key]) !== JSON.stringify(shoot[key])).map((key) => [key, next[key]]));
    const result = await send(shoot.id
      ? { do: "editShoot", id: shoot.id, shoot: changed }
      : {
        do: "createShoot",
        shoot: { project: next.project, code: next.code, name: next.name, location: next.location, date: next.date, endDate: next.endDate, call: next.call, wrap: next.wrap, crew },
      });
    setSaving(false);
    if (result.error !== undefined) return setError(result.error);
    router.push(`/shoots/${result.id}`);
  }

  const input = (key: "name" | "location" | "code" | "date" | "endDate" | "call" | "wrap", label: string, type = "text", placeholder?: string) => (
    <Labelled label={label}>
      <input
        required
        type={type}
        value={draft[key]}
        placeholder={placeholder}
        disabled={key === "date" && !!started}
        // Clearing a date or time gives "", which the schedule cannot use.
        onChange={(e) => (type === "text" || e.target.value) && set(key === "date" ? moveTo(shoot, e.target.value, draft) : { [key]: e.target.value })}
        className={field}
      />
    </Labelled>
  );

  return (
    <form onSubmit={save}>
      <div className={modules}>
        <Section title="Shoot">
          <div className="space-y-4">
            {!shoot.id && (
              <Labelled label="Project">
                <select value={draft.project} onChange={(e) => {
                  const nameOf = (id: string) => projects.find((project) => project.id === id)?.name;
                  // A name someone typed stays, one that came from the project follows it.
                  set({ project: e.target.value, ...(draft.name === nameOf(draft.project) && { name: nameOf(e.target.value) }) });
                }} className={field}>
                  {projects.filter((project) => canShoot(project) && can(me, "shoots", project.space)).map((project) => <option key={project.id} value={project.id}>{project.name}, {project.client}</option>)}
                </select>
              </Labelled>
            )}
            {input("name", "Shoot name", "text", "Spring menu, day one")}
            {input("location", "Location", "text", "Address or place name")}
            {input("code", "Shoot code")}
            <div className="grid grid-cols-2 gap-4">{input("date", "First day", "date")}{input("endDate", "Last day", "date")}</div>
            <div className="grid grid-cols-2 gap-4">{input("call", "Daily start", "time")}{input("wrap", "Daily end", "time")}</div>
          </div>
          {lostKit > 0 && <p className="mt-4 text-small text-red">Kit already out on these days: {lostKit}. Saving takes it off this shoot.</p>}
        </Section>
        <div id="crew" className="scroll-mt-4 xl:col-span-2">
        <Section title="Crew">
          <CrewPicker users={users} busy={busy} crew={crew} from={draft.date} to={draft.endDate} onPick={(role, id) => set({ crew: { ...draft.crew, [role]: id } })} />
        </Section>
        </div>
      </div>
      <FloatingAction>
        <p role="alert" className="mb-2 rounded-block bg-white p-4 text-red empty:hidden">{error && <span key={error} className="shake block">{error}</span>}</p>
        <button disabled={saving} className={`${button()} w-full`}><Icon name={shoot.id ? "check" : "plus"} size={20} /> {saving ? "Saving" : shoot.id ? "Save changes" : "Create shoot"}</button>
      </FloatingAction>
    </form>
  );
}
