"use client";

import { useState } from "react";
import { uploadPdf } from "@/lib/files";
import type { ProposalFile } from "@/lib/types";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { button, list } from "../ui/styles";

type Props = { files: ProposalFile[]; canEdit: boolean; onAdd: (file: ProposalFile) => void; onRemove: (id: string) => void };

/** The PDFs of a proposal. Everyone can open and download them, editors can add and remove. */
export function ProposalFiles({ files, canEdit, onAdd, onRemove }: Props) {
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState("");

  async function add(picked: File[]) {
    setError("");
    for (const file of picked) {
      setUploading(file.name);
      try {
        onAdd(await uploadPdf(file));
      } catch (problem) {
        setError((problem as Error).message);
      }
    }
    setUploading("");
  }

  return (
    <div>
      {files.length > 0 && (
        <ul className={list}>
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-4 py-2">
              <span className="grid h-11 w-9 shrink-0 place-items-center rounded-md bg-ink text-tiny font-medium text-white">PDF</span>
              <span className="min-w-0 flex-1">
                <a href={`/files/${file.id}`} target="_blank" rel="noreferrer" className="block truncate font-medium underline underline-offset-4">{file.name}</a>
                <span className="text-small text-mute">{fileSize(file.size)}</span>
              </span>
              <a href={`/files/${file.id}?download`} aria-label={`Download ${file.name}`} title={`Download ${file.name}`} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink/8 transition duration-500 ease-spring hover:bg-ink hover:text-white active:scale-90 active:duration-100 lg:duration-150">
                <Icon name="download" size={20} />
              </a>
              {canEdit && <IconButton icon="close" label={`Remove ${file.name}`} onClick={() => onRemove(file.id)} />}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <label className={`${button("line")} mt-4 w-full has-focus-visible:outline-2 has-focus-visible:outline-offset-2`}>
          <Icon name="plus" size={20} /> {uploading ? "Uploading" : "Add PDF"}
          <input type="file" accept="application/pdf,.pdf" multiple disabled={!!uploading} className="sr-only" onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
        </label>
      )}
      <p role="status" className="truncate text-small text-mute not-empty:mt-2">{uploading}</p>
      <p role="alert" className="text-small text-alert not-empty:mt-2">{error}</p>
    </div>
  );
}

const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
