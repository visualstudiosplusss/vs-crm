"use client";

import { useEffect, useState } from "react";
import { getFile, pdfProblem, putFile } from "@/lib/files";
import type { ProposalFile } from "@/lib/types";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { button, list } from "../ui/styles";

type Change = (files: ProposalFile[]) => ProposalFile[];

/** The PDFs of a proposal. Everyone can open them, editors can add and remove. */
export function ProposalFiles({ files, canEdit, onChange }: { files: ProposalFile[]; canEdit: boolean; onChange: (change: Change) => void }) {
  const [error, setError] = useState("");

  async function add(picked: File[]) {
    setError("");
    for (const file of picked) {
      try {
        const problem = await pdfProblem(file);
        if (problem) { setError(problem); continue; }
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
        await putFile(id, new Blob([file], { type: "application/pdf" }));
        onChange((current) => [...current, { id, name: file.name, size: file.size }]);
      } catch {
        setError(`${file.name} could not be saved in this browser.`);
      }
    }
  }

  return (
    <div>
      {files.length > 0 && (
        <ul className={list}>
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-3 py-2">
              <span className="grid h-11 w-9 shrink-0 place-items-center rounded-md bg-ink text-tiny font-medium text-white">PDF</span>
              <FileLink file={file} />
              {canEdit && <IconButton icon="close" label={`Remove ${file.name}`} onClick={() => onChange((current) => current.filter((f) => f.id !== file.id))} />}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <label className={`${button("line")} mt-3 w-full has-focus-visible:outline-2 has-focus-visible:outline-offset-2`}>
          <Icon name="plus" size={20} /> Add PDF
          <input type="file" accept="application/pdf,.pdf" multiple className="sr-only" onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
        </label>
      )}
      <p role="alert" className="text-small text-alert not-empty:mt-2">{error}</p>
    </div>
  );
}

function FileLink({ file }: { file: ProposalFile }) {
  const [url, setUrl] = useState<string | null>();

  useEffect(() => {
    let made = "";
    let gone = false;
    getFile(file.id).catch(() => undefined).then((blob) => {
      if (gone) return;
      if (blob) made = URL.createObjectURL(blob);
      setUrl(made || null);
    });
    return () => { gone = true; URL.revokeObjectURL(made); };
  }, [file.id]);

  const size = file.size < 1024 * 1024 ? `${Math.ceil(file.size / 1024)} KB` : `${(file.size / 1024 / 1024).toFixed(1)} MB`;
  return (
    <span className="min-w-0 flex-1">
      {url
        ? <a href={url} target="_blank" rel="noreferrer" className="block truncate font-medium underline underline-offset-4">{file.name}</a>
        : <span className="block truncate font-medium">{file.name}</span>}
      <span className="text-small text-mute">{url === null ? "Saved in another browser" : size}</span>
    </span>
  );
}
