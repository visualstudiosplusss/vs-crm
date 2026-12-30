"use client";

import { useState } from "react";
import { save } from "@/lib/store";
import type { Change } from "@/lib/server/input";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { button, field, meta } from "../ui/styles";

/** Opens the files, and lets whoever uploads them paste where they are. `short` is for on the board, where it is one of a row of small actions. */
export function DriveLink({ link, of, change, short }: { link?: string; of: string; /** Left out for people who can only open it. */ change?: (link: string | null) => Change; short?: boolean }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !change) return;
    const typed = String(new FormData(event.currentTarget).get("link")).trim();
    // Links copied from an address bar can miss the start.
    const url = !typed || /^https?:\/\//i.test(typed) ? typed : `https://${typed}`;
    if (url && !(URL.canParse(url) && new URL(url).hostname.includes("."))) return setError("Paste the whole link, like https://drive.google.com/…");
    setSaving(true);
    const result = await save(change(url || null));
    setSaving(false);
    setError(result.error ?? "");
    if (!result.error) setEditing(false);
  }

  if (!link && !change) return null;
  const name = link && (/(^|\.)google\.com$/.test(new URL(link).hostname) ? "Drive" : "Files");
  if (short && !editing) {
    return link
      ? <a href={link} target="_blank" rel="noreferrer" aria-label={`Open the files of ${of}`} className={`${meta} font-medium`}><Icon name="clip" size={16} /> {name}</a>
      : <button type="button" aria-label={`Add the Drive link of ${of}`} onClick={() => setEditing(true)} className={`${meta} text-mute`}><Icon name="clip" size={16} /> Drive</button>;
  }
  return (
    <div className={`relative z-1 ${short ? "order-1 w-full px-2" : ""}`}>
      {editing ? (
        <form onSubmit={submit} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setEditing(false); setError(""); } }} className="flex items-center gap-2">
          <input name="link" inputMode="url" autoFocus autoComplete="off" maxLength={1000} defaultValue={link} aria-label={`Google Drive link of ${of}`} placeholder="Paste Drive link" className={`${field} ${short ? "min-h-10! px-2!" : ""}`} />
          <button disabled={saving} aria-label="Save link" className={`grid shrink-0 place-items-center rounded-full bg-ink text-white disabled:opacity-40 ${short ? "size-10" : "size-12"}`}><Icon name="check" size={18} /></button>
        </form>
      ) : link ? (
        <div className="flex items-center gap-2">
          <a href={link} target="_blank" rel="noreferrer" aria-label={`Open the files of ${of}`} className={`${button("line")} flex-1`}>
            <Icon name="clip" size={18} /> {name === "Drive" ? "Open in Drive" : "Open files"}
          </a>
          {change && <IconButton icon="edit" label={`Change the link of ${of}`} onClick={() => setEditing(true)} />}
        </div>
      ) : (
        <button type="button" onClick={() => setEditing(true)} className={`${button("line")} w-full`}><Icon name="clip" size={18} /> Add Drive link</button>
      )}
      <p role="alert" className="mt-1 text-small text-red empty:hidden">{error}</p>
    </div>
  );
}
