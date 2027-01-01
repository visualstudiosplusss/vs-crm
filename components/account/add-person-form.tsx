"use client";

import { useState } from "react";
import { newPassword } from "@/lib/new-password";
import { alsoDoes, mainWork } from "@/lib/schedule";
import { save, useApp } from "@/lib/store";
import type { User } from "@/lib/types";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";
import { AlsoPicker, SpacePicker, readTitle, TitleOptions, titleValue } from "./title-select";

/** Adds an account, or makes one for `user`, who was only a name until now. */
export function AddPersonForm({ user }: { user?: User }) {
  const { users, titles, works, spaces } = useApp();
  // With one space there is nothing to choose.
  const start = user?.spaces?.length ? user.spaces : spaces.length === 1 ? [spaces[0].id] : [];
  const [inside, setInside] = useState(start);
  const [also, setAlso] = useState(user ? alsoDoes(user) : []);
  const [message, setMessage] = useState({ text: "", bad: false });

  const [made, setMade] = useState(false);

  async function add(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = user?.name ?? String(values.get("name")).trim();
    const email = String(values.get("email")).trim().toLowerCase();
    const password = String(values.get("password"));
    const title = readTitle(String(values.get("role")), titles);
    if (!name || !title) return setMessage({ text: "Fill in the name and role.", bad: true });
    if (title.role !== "admin" && !inside.length) return setMessage({ text: "Choose at least one space, or they will see no projects.", bad: true });
    if (users.some((u) => u.email.toLowerCase() === email)) return setMessage({ text: `${email} already has an account.`, bad: true });
    const { error } = await save(user ? { do: "giveAccount", id: user.id, email, ...title, also, spaces: inside, password } : { do: "addUser", name, email, ...title, also, spaces: inside, password });
    if (error) return setMessage({ text: error, bad: true });
    setMessage({ text: `${name} added. Give them this password: ${password}`, bad: false });
    // The window stays open on the password, with nothing left to send.
    setMade(true);
  }

  if (made) return <p role="status" className="break-words">{message.text}</p>;
  return (
    <form onSubmit={add} className="space-y-4">
      {!user && <Labelled label="Name"><input name="name" required maxLength={80} autoComplete="off" className={field} /></Labelled>}
      <Labelled label="Email"><input name="email" type="email" required autoComplete="off" className={field} /></Labelled>
      <Labelled label="Role">
        <select name="role" required defaultValue={user ? titleValue(user) : ""} className={field}>
          <option value="" disabled>Choose a role</option>
          <TitleOptions titles={titles} />
        </select>
      </Labelled>
      <AlsoPicker main={user && mainWork(user)} also={also} works={works} label="What else they do" onChange={setAlso} />
      <SpacePicker spaces={spaces} on={inside} label="Their spaces" onToggle={(id, on) => setInside(on ? [...inside, id] : inside.filter((space) => space !== id))} />
      <Labelled label="Password to give them">
        <input name="password" required minLength={10} maxLength={200} autoComplete="off" spellCheck={false} placeholder="At least 10 characters" className={field} />
      </Labelled>
      <button type="button" onClick={(e) => { (e.currentTarget.form!.elements.namedItem("password") as HTMLInputElement).value = newPassword(); }} className={`${button("line")} w-full`}>Make a strong password</button>
      <button className={`${button()} w-full`}>{user ? "Make account" : "Add account"}</button>
      <p role="status" className={`text-small break-words ${message.bad ? "text-red" : ""}`}>{message.text}</p>
    </form>
  );
}
