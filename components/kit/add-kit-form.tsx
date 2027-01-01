"use client";

import { useState } from "react";
import { KIT_CATEGORIES } from "@/lib/kit";
import { save, useApp } from "@/lib/store";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";

export function AddKitForm({ onSaved }: { onSaved: () => void }) {
  const { allKit } = useApp();
  const [error, setError] = useState("");

  async function add(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name")).trim();
    const category = KIT_CATEGORIES.find((c) => c === values.get("category"));
    if (!name || !category) return setError("Fill in the name and type.");
    const known = allKit.find((item) => item.name.toLowerCase() === name.toLowerCase());
    if (known && !known.removed) return setError(`${known.name} is already in the kit list. Give this one another name or number.`);
    const result = await save({ do: "addKit", name, category });
    if (result.error) return setError(result.error);
    onSaved();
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
      <p role="alert" className="text-small text-red empty:hidden">{error}</p>
    </form>
  );
}
