"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { busyPeople, CREW_ROLES, dayCount, moveTo, takenKit } from "@/lib/schedule";
import { newId, saveShoot, useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { FloatingAction } from "../ui/floating-action";
import { Icon } from "../ui/icon";
import { Labelled } from "../ui/labelled";
import { Section } from "../ui/section";
import { button, field, modules } from "../ui/styles";
import { ProposalFiles } from "./proposal-files";
import { CrewPicker } from "./crew-picker";

/** Creates a shoot, or edits one when `shoot.id` is set. `start` fills the form with other values than the saved ones. */
export function ShootForm({ shoot, start = shoot }: { shoot: Shoot; start?: Shoot }) {
  const { users, shoots, archive } = useApp();
  const router = useRouter();
  const [draft, setDraft] = useState(start);
  const [error, setError] = useState("");

  const busy = busyPeople(shoots, draft.date, draft.endDate, shoot.id);
  const taken = takenKit(shoots, draft.date, draft.endDate, shoot.id);
  const lostKit = draft.kit.filter((id) => taken.has(id)).length;
  // Someone picked earlier drops out if the new date clashes for them.
  const crew: Shoot["crew"] = {};
  for (const role of CREW_ROLES) {
    const user = users.find((u) => u.id === draft.crew[role] && u.role === role && !busy.has(u.id));
    if (user) crew[role] = user.id;
  }

  const started = shoot.logs.at(-1)?.start.slice(0, 10);

  const set = (change: Partial<Shoot>) => {
    setDraft((current) => ({ ...current, ...change }));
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
      proposal: draft.proposal.trim(),
      crew,
      kit: draft.kit.filter((id) => !taken.has(id)),
    };
    if (!next.code || !next.name || !next.client || !next.location) return setError("Fill in the name, client, location and code.");
    if ([...shoots, ...archive].some((s) => s.code === next.code && s.id !== shoot.id)) return setError(`${next.code} is already used. Choose another code.`);
    if (next.endDate < next.date) return setError("The last day must be on or after the first day.");
    if (dayCount(next) > 31) return setError("A shoot can last up to 31 days.");
    if (started && next.endDate < started) return setError("The last day cannot be before a day that already has times.");
    // shortcut: planned times stay within one day, add an end date if overnight shoots need planning.
    if (next.wrap <= next.call) return setError("The end time must be after the start time.");
    if (!crew.creative) return setError("Choose a creative who is free on every day.");
    if (!crew.camera) return setError("Choose a camera person who is free on every day.");
    saveShoot(next);
    router.push(`/shoots/${next.id}`);
  }

  const input = (key: "name" | "client" | "location" | "code" | "date" | "endDate" | "call" | "wrap", label: string, type = "text", placeholder?: string) => (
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
            {input("name", "Name", "text", "Spring menu")}
            {input("client", "Client")}
            {input("location", "Location", "text", "Address or place name")}
            {input("code", "Project code")}
            <div className="grid grid-cols-2 gap-3">{input("date", "First day", "date")}{input("endDate", "Last day", "date")}</div>
            <div className="grid grid-cols-2 gap-3">{input("call", "Daily start", "time")}{input("wrap", "Daily end", "time")}</div>
          </div>
          {lostKit > 0 && <p className="mt-4 text-small text-alert">Kit already out on these days: {lostKit}. Saving takes it off this shoot.</p>}
        </Section>
        <Section title="Proposal" className="lg:max-xl:col-start-1">
          <div className="space-y-4">
            <Labelled label="Idea (optional)">
              <textarea rows={4} value={draft.proposal} onChange={(e) => set({ proposal: e.target.value })} placeholder="The idea, the shots, the mood" className={field} />
            </Labelled>
            <ProposalFiles files={draft.files} canEdit onChange={(change) => setDraft((current) => ({ ...current, files: change(current.files) }))} />
          </div>
        </Section>
        <Section title="Crew" className="lg:max-xl:col-start-2 lg:max-xl:row-span-2 lg:max-xl:row-start-1">
          <CrewPicker users={users} busy={busy} crew={crew} onPick={(role, id) => set({ crew: { ...draft.crew, [role]: id } })} />
        </Section>
      </div>
      <FloatingAction>
        <p role="alert" className="mb-1.5 rounded-block bg-white p-4 text-alert empty:hidden">{error && <span key={error} className="shake block">{error}</span>}</p>
        <button className={`${button()} w-full`}><Icon name={shoot.id ? "check" : "plus"} size={20} /> {shoot.id ? "Save changes" : "Create shoot"}</button>
      </FloatingAction>
    </form>
  );
}
