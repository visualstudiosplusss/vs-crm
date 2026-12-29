"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { busyPeople, CREW_ROLES, takenKit } from "@/lib/schedule";
import { newId, saveShoot, useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { Labelled } from "../ui/labelled";
import { Section } from "../ui/section";
import { button, field } from "../ui/styles";
import { CrewPicker } from "./crew-picker";

/** Creates a shoot, or edits one when `shoot.id` is set. */
export function ShootForm({ shoot }: { shoot: Shoot }) {
  const { users, shoots } = useApp();
  const router = useRouter();
  const [draft, setDraft] = useState(shoot);
  const [error, setError] = useState("");

  const busy = busyPeople(shoots, draft.date, shoot.id);
  const taken = takenKit(shoots, draft.date, shoot.id);
  const lostKit = draft.kit.filter((id) => taken.has(id)).length;
  // Someone picked earlier drops out if the new date clashes for them.
  const crew: Shoot["crew"] = {};
  for (const role of CREW_ROLES) {
    const user = users.find((u) => u.id === draft.crew[role] && u.role === role && !busy.has(u.id));
    if (user) crew[role] = user.id;
  }

  const set = (change: Partial<Shoot>) => {
    setDraft({ ...draft, ...change });
    setError("");
  };

  function save(event: React.SubmitEvent) {
    event.preventDefault();
    const next: Shoot = {
      ...draft,
      id: shoot.id || newId(),
      code: draft.code.trim().toUpperCase(),
      name: draft.name.trim(),
      client: draft.client.trim(),
      location: draft.location.trim(),
      crew,
      kit: draft.kit.filter((id) => !taken.has(id)),
    };
    if (!next.code || !next.name || !next.client || !next.location) return setError("Fill in the name, client, location and code.");
    if (shoots.some((s) => s.code === next.code && s.id !== shoot.id)) return setError(`${next.code} is already used. Choose another code.`);
    // shortcut: planned times stay within one day, add an end date if overnight shoots need planning.
    if (next.wrap <= next.call) return setError("The end time must be after the start time.");
    if (!crew.creative) return setError("Choose a creative who is free that day.");
    if (!crew.camera) return setError("Choose a camera person who is free that day.");
    saveShoot(next);
    router.push(`/shoots/${next.id}`);
  }

  const input = (key: "name" | "client" | "location" | "code" | "date" | "call" | "wrap", label: string, type = "text", placeholder?: string) => (
    <Labelled label={label}>
      <input
        required
        type={type}
        value={draft[key]}
        placeholder={placeholder}
        disabled={key === "date" && !!shoot.startedAt}
        // Clearing a date or time gives "", which the schedule cannot use.
        onChange={(e) => (type === "text" || e.target.value) && set({ [key]: e.target.value })}
        className={field}
      />
    </Labelled>
  );

  return (
    <form onSubmit={save}>
      <div className="grid items-start gap-1.5 lg:grid-cols-2">
        <Section title="Shoot">
          <div className="space-y-4">
            {input("name", "Name", "text", "Spring menu")}
            {input("client", "Client")}
            {input("location", "Location", "text", "Address or place name")}
            {input("code", "Project code")}
            {input("date", "Date", "date")}
            <div className="grid grid-cols-2 gap-3">{input("call", "Start", "time")}{input("wrap", "End", "time")}</div>
          </div>
          {lostKit > 0 && <p className="mt-4 text-small text-alert">Kit already out that day: {lostKit}. Saving takes it off this shoot.</p>}
        </Section>
        <Section title="Crew">
          <CrewPicker users={users} busy={busy} crew={crew} onPick={(role, id) => set({ crew: { ...draft.crew, [role]: id } })} />
        </Section>
      </div>
      <p role="alert" className="text-alert not-empty:mt-1.5 not-empty:rounded-block not-empty:bg-white not-empty:p-4">{error}</p>
      <button className={`${button()} mt-1.5 w-full`}>{shoot.id ? "Save changes" : "Create shoot"}</button>
    </form>
  );
}
