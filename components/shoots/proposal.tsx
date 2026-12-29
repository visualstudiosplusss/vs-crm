"use client";

import { useState } from "react";
import { canWriteProposal } from "@/lib/schedule";
import { saveShoot, useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { Empty } from "../ui/empty";
import { Section } from "../ui/section";
import { button, field, textLink } from "../ui/styles";

export function Proposal({ shoot }: { shoot: Shoot }) {
  const { me } = useApp();
  const [draft, setDraft] = useState<string | null>(null);
  const writes = canWriteProposal(me, shoot);

  if (draft !== null) {
    return (
      <Section title="Proposal">
        <form onSubmit={(e) => { e.preventDefault(); saveShoot({ ...shoot, proposal: draft.trim() }); setDraft(null); }}>
          <label className="sr-only" htmlFor="proposal">Proposal</label>
          <textarea id="proposal" autoFocus rows={8} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="The idea, the shots, the mood" className={field} />
          <div className="mt-3 flex gap-2">
            <button className={`${button()} flex-1`}>Save proposal</button>
            <button type="button" onClick={() => setDraft(null)} className={button("line")}>Cancel</button>
          </div>
        </form>
      </Section>
    );
  }
  return (
    <Section title="Proposal" aside={writes && <button onClick={() => setDraft(shoot.proposal)} className={textLink}>{shoot.proposal ? "Edit proposal" : "Write proposal"}</button>}>
      {shoot.proposal ? <p className="max-w-prose whitespace-pre-line">{shoot.proposal}</p> : <Empty>{writes ? "Write the idea so the crew can prepare." : "The creative has not written one yet."}</Empty>}
    </Section>
  );
}
