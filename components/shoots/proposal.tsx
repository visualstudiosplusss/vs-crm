"use client";

import { useState } from "react";
import { canWriteProposal, hasProposal } from "@/lib/projects";
import { tap, useApp } from "@/lib/store";
import type { Project } from "@/lib/types";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { Section } from "../ui/section";
import { ProposalFiles } from "./proposal-files";
import { button, field } from "../ui/styles";

export function Proposal({ project }: { project: Project }) {
  const { me } = useApp();
  const [draft, setDraft] = useState<string | null>(null);
  const writes = canWriteProposal(me, project);

  if (draft !== null) {
    return (
      <Section title="Proposal">
        <form onSubmit={(e) => { e.preventDefault(); tap({ do: "setProposal", id: project.id, text: draft.trim() }); setDraft(null); }}>
          <label className="sr-only" htmlFor="proposal">Proposal</label>
          <textarea id="proposal" autoFocus rows={8} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="The idea, the shots, the mood" className={field} />
          <div className="mt-4 flex gap-2">
            <button className={`${button()} flex-1`}>Save text</button>
            <button type="button" onClick={() => setDraft(null)} className={button("line")}>Cancel</button>
          </div>
        </form>
      </Section>
    );
  }
  return (
    <Section title="Proposal" aside={writes && <IconButton icon="edit" label={project.proposal ? "Edit text" : "Write text"} onClick={() => setDraft(project.proposal)} />}>
      {project.proposal && <p className="mb-4 max-w-prose whitespace-pre-line">{project.proposal}</p>}
      {!hasProposal(project) && <Empty>{writes ? "Write the idea or add a PDF so the crew can prepare." : "The creative has not added one yet."}</Empty>}
      <ProposalFiles files={project.files} canEdit={writes}
        onAdd={(file) => tap({ do: "addFile", id: project.id, file: file.id })} onRemove={(file) => tap({ do: "removeFile", id: project.id, file })} />
    </Section>
  );
}
