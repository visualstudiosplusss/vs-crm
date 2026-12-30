"use client";

import { useState } from "react";
import type { Change } from "@/lib/server/input";
import { save } from "@/lib/store";
import type { Space } from "@/lib/types";
import { Dialog } from "../ui/dialog";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";

/** Adds a space, or renames and removes `space`. */
export function SpaceDialog({ space, onClose }: { space?: Space; onClose: () => void }) {
  const [error, setError] = useState("");
  const run = async (change: Change) => {
    const result = await save(change);
    setError(result.error ?? "");
    if (!result.error) onClose();
  };
  return (
    <Dialog title={space ? "Edit space" : "New space"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const name = String(new FormData(e.currentTarget).get("name"));
        run(space ? { do: "renameSpace", id: space.id, name } : { do: "addSpace", name });
      }}>
        <Labelled label="Name"><input name="name" required maxLength={40} autoFocus={!space} autoComplete="off" defaultValue={space?.name} placeholder="Commercials" className={field} /></Labelled>
        <p role="alert" className="text-small text-red empty:hidden">{error}</p>
        <button className={`${button()} w-full`}>{space ? "Save name" : "Add space"}</button>
        {space && <button type="button" onClick={() => run({ do: "deleteSpace", id: space.id })} className={`${button("line")} w-full text-red`}>Remove space</button>}
      </form>
    </Dialog>
  );
}
