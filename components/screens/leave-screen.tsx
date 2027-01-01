"use client";

import Link from "next/link";
import { approvesLeave, isAway, leaveDates, leaveName, seesLeave } from "@/lib/leave";
import { isOn } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import type { Leave } from "@/lib/types";
import { LeaveForm } from "../leave/leave-form";
import { AddButton } from "../ui/add-button";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { chip, list } from "../ui/styles";

/** When people are away. Everyone asks for their own, those who plan see everybody's, and project managers and admins approve it. */
export function LeaveScreen() {
  const { me, users, shoots, leaves, today } = useApp();
  const all = seesLeave(me);
  const seen = leaves.filter((leave) => (all || leave.who === me.id) && users.some((user) => user.id === leave.who)).sort((a, b) => `${a.from}${a.start ?? ""}`.localeCompare(`${b.from}${b.start ?? ""}`));
  const approved = seen.filter((leave) => leave.status === "approved"), waiting = seen.filter((leave) => leave.status === "pending"), declined = seen.filter((leave) => leave.status === "declined" && leave.to >= today);
  const now = approved.filter((leave) => isAway(leave, today)), next = approved.filter((leave) => leave.from > today), past = seen.filter((leave) => leave.to < today && leave.status !== "pending").reverse();

  const rows = (some: Leave[]) => (
    <ul className={list}>
      {some.map((leave) => {
        const user = users.find((u) => u.id === leave.who)!;
        const booked = leave.to >= today && leave.status !== "declined" ? shoots.filter((shoot) => isOn(shoot, user.id) && isAway(leave, shoot.date, shoot.endDate)) : [];
        return (
          <li key={leave.id} className="py-1">
            <Person user={user} detail={<span className="whitespace-normal">{leaveName(leave)}, {leaveDates(leave)}</span>}>
              {(approvesLeave(me) || leave.who === me.id) && <IconButton look="bare" icon="trash" label={`Remove leave of ${user.name}, ${leaveDates(leave)}`} onClick={() => { if (confirm(`Remove this leave of ${user.name}, ${leaveDates(leave)}?`)) tap({ do: "removeLeave", id: leave.id }); }} />}
            </Person>
            {booked.map((shoot) => <p key={shoot.id} className="pb-2 pl-13 text-small text-red-deep">Booked on <Link href={`/shoots/${shoot.id}`} className="font-medium underline underline-offset-4">{shoot.name}</Link> then</p>)}
            {leave.status === "pending" && approvesLeave(me) && (
              <p className="flex gap-2 pb-2 pl-13">
                {([["Approve", true, "check"], ["Decline", false, "close"]] as const).map(([label, yes, icon]) => <button key={label} type="button" aria-label={`${label} leave of ${user.name}, ${leaveDates(leave)}`} onClick={() => tap({ do: "answerLeave", id: leave.id, approved: yes })} className={`${chip} gap-1.5`}><Icon name={icon} size={16} /> {label}</button>)}
              </p>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <PageHeader title="Leave" sub={all ? "Who is away, and when." : "The days you are away, and whether they are approved."}
        action={<AddButton label={approvesLeave(me) ? "Add" : "Ask"} title={approvesLeave(me) ? "Add leave" : "Ask for leave"}>{(close) => <LeaveForm onSaved={close} />}</AddButton>} />
      <div className="grid max-w-3xl grid-cols-1 gap-4 *:min-w-0">
          {waiting.length > 0 && <Section title={approvesLeave(me) ? "To approve" : "Pending"} count={waiting.length}>{rows(waiting)}</Section>}
          {now.length > 0 && <Section title="Today" count={now.length}>{rows(now)}</Section>}
          <Section title="Coming up" count={next.length}>{next.length ? rows(next) : <p className="text-mute">No leave planned.</p>}</Section>
          {declined.length > 0 && <Section title="Declined" count={declined.length}>{rows(declined)}</Section>}
          {past.length > 0 && <details className="rounded-block pane p-4 sm:p-5"><summary className="min-h-8 cursor-pointer text-lead font-extrabold">Past year <span className="text-mute">({past.length})</span></summary>{rows(past)}</details>}
      </div>
    </>
  );
}
