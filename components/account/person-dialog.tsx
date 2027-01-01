"use client";

import { useState } from "react";
import { alsoDoes, mainWork } from "@/lib/schedule";
import { save, tap, useApp } from "@/lib/store";
import type { User } from "@/lib/types";
import { Dialog } from "../ui/dialog";
import { Icon } from "../ui/icon";
import { Labelled } from "../ui/labelled";
import { button, field } from "../ui/styles";
import { AddPersonForm } from "./add-person-form";
import { AlsoPicker, SpacePicker, readTitle, TitleOptions, titleValue } from "./title-select";

/** Everything an admin can change about one person. Someone who is only a name gets an account here. */
export function PersonDialog({ user, onReset, onRemove, onClose }: { user: User; onReset: () => void; onRemove: () => void; onClose: () => void }) {
  const { me, titles, works, spaces } = useApp();
  return (
    <Dialog title={user.name} onClose={onClose}>
      {user.noAccount ? <AddPersonForm user={user} /> : (
        <div className="grid gap-5">
          <EmailForm key={user.email} user={user} />
          <Labelled label="Role">
            <select value={titleValue(user)} disabled={user.id === me.id} onChange={(e) => tap({ do: "setRole", id: user.id, ...readTitle(e.target.value, titles)! })} className={field}>
              <TitleOptions titles={titles} />
            </select>
          </Labelled>
          <AlsoPicker main={mainWork(user)} also={alsoDoes(user)} works={works} label={`What else ${user.name} does`} onChange={(also) => tap({ do: "setAlso", id: user.id, also })} />
          {user.role !== "admin" && <SpacePicker spaces={spaces} on={user.spaces ?? []} label={`Spaces of ${user.name}`} onToggle={(space, on) => tap({ do: "joinSpace", id: user.id, space, on })} />}
          <button type="button" onClick={onReset} className={button("line")}><Icon name="key" size={20} /> New password</button>
        </div>
      )}
      {user.id !== me.id && <button type="button" onClick={onRemove} className={`${button("line")} mt-3 w-full text-red`}>{user.noAccount ? "Remove from the list" : "Delete account"}</button>}
    </Dialog>
  );
}

/** The address they sign in with. Saving comes up once it is different. */
function EmailForm({ user }: { user: User }) {
  const [email, setEmail] = useState(user.email);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    const result = await save({ do: "setEmail", id: user.id, email });
    setSaving(false);
    setError(result.error ?? "");
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      <Labelled label="Email"><input type="email" required maxLength={200} autoComplete="off" autoCapitalize="none" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} className={field} /></Labelled>
      <p role="alert" className="text-small text-red empty:hidden">{error}</p>
      {email.trim().toLowerCase() !== user.email && (
        <>
          <p className="text-small text-mute">They sign in with the new email from then on. Their password stays the same.</p>
          <button disabled={saving} className={button()}>{saving ? "Saving" : "Save email"}</button>
        </>
      )}
    </form>
  );
}
