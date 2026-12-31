"use client";

import { useState } from "react";
import { can } from "@/lib/schedule";
import { seesErrands } from "@/lib/errands";
import { useApp } from "@/lib/store";
import { ErrandForm } from "../todos/errand-form";
import { ErrandList } from "../todos/errand-list";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { Segmented } from "../ui/segmented";

/** To-dos that belong to no project: your own, and everyone's for those who manage. */
export function TodosScreen() {
  const { me, users, errands } = useApp();
  const [show, setShow] = useState<"mine" | "all">("mine");
  const manages = seesErrands(me);
  const all = manages && show === "all";
  const open = errands.filter((errand) => !errand.done).sort((a, b) => (a.due ?? "9").localeCompare(b.due ?? "9"));
  const mine = open.filter((errand) => errand.who === me.id);
  const done = errands.filter((errand) => errand.done && (all || errand.who === me.id)).sort((a, b) => b.done!.localeCompare(a.done!));
  const nobody = open.filter((errand) => !errand.who);

  return (
    <>
      <PageHeader title="To-dos" sub={manages ? "Small jobs that are not part of a project." : "Small jobs that are not part of a project. Project managers can see them too."} />
      {manages && (
        <div className="mb-4 lg:max-w-md">
          <Segmented label="Show" value={show} onChange={setShow} options={[{ value: "mine", label: `Mine (${mine.length})` }, { value: "all", label: `Everyone (${open.length})` }]} />
        </div>
      )}
      <div className="grid grid-cols-1 items-start gap-4 *:min-w-0 lg:grid-cols-[1fr_2fr]">
        <Section title="New to-do"><ErrandForm onSaved={(who) => { if (who !== me.id && can(me, "tasks")) setShow("all"); }} /></Section>
        <div className="grid grid-cols-1 gap-4 *:min-w-0">
          {!all && <Section title="Your to-dos" count={mine.length}>{mine.length ? <ErrandList errands={mine} /> : <p className="text-mute">Nothing to do. Add something you want to remember.</p>}</Section>}
          {all && !open.length && <Section title="Everyone's to-dos"><p className="text-mute">Nobody has an open to-do.</p></Section>}
          {all && nobody.length > 0 && <Section title="Nobody yet" count={nobody.length}><ErrandList errands={nobody} /></Section>}
          {all && users.map((user) => {
            const theirs = open.filter((errand) => errand.who === user.id);
            return theirs.length > 0 && <Section key={user.id} title={user.name} count={theirs.length}><ErrandList errands={theirs} /></Section>;
          })}
          {done.length > 0 && (
            <details className="rounded-block pane p-4 sm:p-5">
              <summary className="min-h-8 cursor-pointer text-lead font-extrabold">Done in the last 30 days <span className="text-mute">({done.length})</span></summary>
              <ErrandList errands={done} />
            </details>
          )}
        </div>
      </div>
    </>
  );
}
