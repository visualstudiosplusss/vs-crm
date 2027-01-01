"use client";

import { tap, useApp } from "@/lib/store";
import type { User } from "@/lib/types";
import { Dialog } from "../ui/dialog";
import { Icon } from "../ui/icon";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";
import { AddPersonForm } from "./add-person-form";
import { AlsoPicker, SpacePicker, readTitle, TitleOptions, titleValue } from "./title-select";

/** Everything an admin can change about one person. Someone who is only a name gets an account here. */
export function PersonDialog({ user, onReset, onRemove, onClose }: { user: User; onReset: () => void; onRemove: () => void; onClose: () => void }) {
  const { me, titles, spaces } = useApp();
  return (
    <Dialog title={user.name} onClose={onClose}>
      {user.noAccount ? <AddPersonForm user={user} /> : (
        <div className="grid gap-5">
          <p className="-mt-4 text-mute break-words">{user.email}</p>
          <Labelled label="Role">
            <select value={titleValue(user)} disabled={user.id === me.id} onChange={(e) => tap({ do: "setRole", id: user.id, ...readTitle(e.target.value, titles)! })} className={field}>
              <TitleOptions titles={titles} />
            </select>
          </Labelled>
          <AlsoPicker main={user.role} also={user.also ?? []} label={`What else ${user.name} does`} onChange={(also) => tap({ do: "setAlso", id: user.id, also })} />
          {user.role !== "admin" && <SpacePicker spaces={spaces} on={user.spaces ?? []} label={`Spaces of ${user.name}`} onToggle={(space, on) => tap({ do: "joinSpace", id: user.id, space, on })} />}
          <button type="button" onClick={onReset} className={button("line")}><Icon name="key" size={20} /> New password</button>
        </div>
      )}
      {user.id !== me.id && <button type="button" onClick={onRemove} className={`${button("line")} mt-3 w-full text-red`}>{user.noAccount ? "Remove from the list" : "Delete account"}</button>}
    </Dialog>
  );
}
