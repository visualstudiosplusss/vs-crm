"use client";

import { useState } from "react";
import { KIT_CATEGORIES } from "@/lib/kit";
import { save, useApp } from "@/lib/store";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";

export function AddKitForm() {
  const { allKit } = useApp();
  const [message, setMessage] = useState({ text: "", bad: false });

  async function add(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const name = String(values.get("name")).trim();
    const category = KIT_CATEGORIES.find((c) => c === values.get("category"));
    if (!name || !category) return setMessage({ text: "Fill in the name and type.", bad: true });
    const known = allKit.find((item) => item.name.toLowerCase() === name.toLowerCase());
    if (known && !known.removed) return setMessage({ text: `${known.name} is already in the inventory. Give this one another name or number.`, bad: true });
    const { error } = await save({ do: "addKit", name, category });
    if (error) return setMessage({ text: error, bad: true });
    setMessage({ text: `${name} added.`, bad: false });
    form.reset();
  }

  return (
    <form onSubmit={add} className="space-y-4">
      <Labelled label="Name"><input name="name" required maxLength={60} autoComplete="off" placeholder="Sony FX3 #3" className={field} /></Labelled>
      <Labelled label="Type">
        <select name="category" required defaultValue="" className={field}>
          <option value="" disabled>Choose a type</option>
          {KIT_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
        </select>
      </Labelled>
      <button className={`${button()} w-full`}>Add item</button>
      <p role="status" className={`text-small ${message.bad ? "text-alert" : ""}`}>{message.text}</p>
    </form>
  );
}
