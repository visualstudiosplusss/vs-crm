"use client";

import { useState } from "react";
import { TITLES } from "@/lib/schedule";
import { newId, saveUser, useApp } from "@/lib/store";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";
import { ROLES, TitleOptions } from "./title-select";

export function AddPersonForm() {
  const { users } = useApp();
  const [message, setMessage] = useState({ text: "", bad: false });

  function add(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name")).trim();
    const email = String(values.get("email")).trim().toLowerCase();
    const role = ROLES.find((r) => r === values.get("role"));
    if (!name || !role) return setMessage({ text: "Fill in the name and title.", bad: true });
    if (users.some((u) => u.email.toLowerCase() === email)) return setMessage({ text: `${email} already has an account.`, bad: true });
    saveUser({ id: newId(), name, email, role });
    setMessage({ text: `${name} added as ${TITLES[role].toLowerCase()}.`, bad: false });
    form.reset();
  }

  return (
    <form onSubmit={add} className="space-y-4">
      <Labelled label="Name"><input name="name" required autoComplete="off" className={field} /></Labelled>
      <Labelled label="Email"><input name="email" type="email" required autoComplete="off" className={field} /></Labelled>
      <Labelled label="Title">
        <select name="role" required defaultValue="" className={field}>
          <option value="" disabled>Choose a title</option>
          <TitleOptions />
        </select>
      </Labelled>
      <button className={`${button()} w-full`}>Add account</button>
      <p role="status" className={`text-small ${message.bad ? "text-alert" : ""}`}>{message.text}</p>
    </form>
  );
}
