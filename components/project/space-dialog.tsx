"use client";

import { useState } from "react";
import type { Change } from "@/lib/server/input";
import { save, useApp } from "@/lib/store";
import type { Space } from "@/lib/types";
import { SpaceMembers } from "../account/space-members";
import { Dialog } from "../ui/dialog";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";

/** Adds a space, or renames and removes `space`. Admins also say who belongs to it. */
export function SpaceDialog({ space: old, onClose }: { space?: Space; onClose: () => void }) {
  const { me, spaces } = useApp();
  const [made, setMade] = useState<string>();
  const space = spaces.find(({ id }) => id === (made ?? old?.id));
  const [error, setError] = useState("");
  const run = async (change: Change) => {
    const result = await save(change);
    setError(result.error ?? "");
    // An admin goes on to choose who is in it.
    if (!result.error && change.do === "addSpace" && me.role === "admin" && "id" in result) setMade(result.id);
    else if (!result.error) onClose();
  };
  return (
    <Dialog title={space ? "Edit space" : "New space"} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault();
        const name = String(new FormData(e.currentTarget).get("name"));
        run(space ? { do: "renameSpace", id: space.id, name } : { do: "addSpace", name });
      }}>
        <Labelled label="Name"><input key={space?.id} name="name" required maxLength={40} autoFocus={!space} autoComplete="off" defaultValue={space?.name} placeholder="Commercials" className={field} /></Labelled>
        <p role="alert" className="text-small text-red empty:hidden">{error}</p>
        <button className={`${button()} w-full`}>{space ? "Save name" : "Add space"}</button>
        {space && <button type="button" onClick={() => run({ do: "deleteSpace", id: space.id })} className={`${button("line")} w-full text-red`}>Remove space</button>}
      </form>
      {space && me.role === "admin" && <div className="mt-6"><SpaceMembers space={space} /></div>}
    </Dialog>
  );
}
