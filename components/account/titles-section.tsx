"use client";

import { useState } from "react";
import { TITLES } from "@/lib/schedule";
import { save, tap, useApp } from "@/lib/store";
import type { Change } from "@/lib/server/input";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { Labelled } from "../ui/labelled";
import { Section } from "../ui/section";
import { button, field, list } from "../ui/styles";
import { ROLES } from "./title-select";

type NewTitle = Extract<Change, { do: "addTitle" }>;

/** Titles beyond the standard ones, each with the rights of one of them. */
export function TitlesSection() {
  const { titles } = useApp();
  const [error, setError] = useState("");

  async function add(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const result = await save({ do: "addTitle", name: String(values.get("name")), role: values.get("role") as NewTitle["role"] });
    setError(result.error ?? "");
    if (!result.error) form.reset();
  }

  return (
    <Section title="Titles">
      {titles.length ? (
        <ul className={list}>
          {titles.map((title) => (
            <li key={title.id} className="flex items-center justify-between gap-4 py-2">
              <span className="min-w-0"><span className="block truncate font-medium">{title.name}</span><span className="text-small text-mute">Same rights as {TITLES[title.role].toLowerCase()}</span></span>
              <IconButton icon="trash" label={`Remove ${title.name}`} onClick={() => tap({ do: "removeTitle", id: title.id })} />
            </li>
          ))}
        </ul>
      ) : <Empty>Add your own titles, like Photographer or Colourist.</Empty>}
      <form onSubmit={add} className="mt-4 space-y-4">
        <Labelled label="New title"><input name="name" required maxLength={40} autoComplete="off" placeholder="Photographer" className={field} /></Labelled>
        <Labelled label="Has the same rights as">
          <select name="role" required defaultValue="" className={field}>
            <option value="" disabled>Choose one</option>
            {ROLES.filter((role) => role !== "admin").map((role) => <option key={role} value={role}>{TITLES[role]}</option>)}
          </select>
        </Labelled>
        <button className={`${button("line")} w-full`}>Add title</button>
        <p role="alert" className="text-small text-alert empty:hidden">{error}</p>
      </form>
    </Section>
  );
}
