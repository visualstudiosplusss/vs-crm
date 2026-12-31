"use client";

import Link from "next/link";
import { isAway, leaveDates, leaveName, plansLeave, seesLeave } from "@/lib/leave";
import { isOn } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import type { Leave } from "@/lib/types";
import { LeaveForm } from "../leave/leave-form";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { list } from "../ui/styles";

/** When people are away. Everyone adds their own, and those who plan see and add everybody's. */
export function LeaveScreen() {
  const { me, users, shoots, leaves, today } = useApp();
  const all = seesLeave(me);
  const seen = leaves.filter((leave) => (all || leave.who === me.id) && users.some((user) => user.id === leave.who)).sort((a, b) => `${a.from}${a.start ?? ""}`.localeCompare(`${b.from}${b.start ?? ""}`));
  const now = seen.filter((leave) => isAway(leave, today)), next = seen.filter((leave) => leave.from > today), past = seen.filter((leave) => leave.to < today).reverse();

  const rows = (some: Leave[]) => (
    <ul className={list}>
      {some.map((leave) => {
        const user = users.find((u) => u.id === leave.who)!;
        const booked = leave.to >= today ? shoots.filter((shoot) => isOn(shoot, user.id) && isAway(leave, shoot.date, shoot.endDate)) : [];
        return (
          <li key={leave.id} className="py-1">
            <Person user={user} detail={`${leaveName(leave)}, ${leaveDates(leave)}`}>
              {(plansLeave(me) || leave.who === me.id) && <IconButton icon="trash" label={`Remove leave of ${user.name}, ${leaveDates(leave)}`} onClick={() => { if (confirm(`Remove this leave of ${user.name}, ${leaveDates(leave)}?`)) tap({ do: "removeLeave", id: leave.id }); }} />}
            </Person>
            {booked.map((shoot) => <p key={shoot.id} className="pb-2 pl-13 text-small text-red-deep">Booked on <Link href={`/shoots/${shoot.id}`} className="font-medium underline underline-offset-4">{shoot.name}</Link> then</p>)}
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <PageHeader title="Leave" sub={all ? "Who is away, and when." : "The days you are away. Project managers can see them."} />
      <div className="grid grid-cols-1 items-start gap-4 *:min-w-0 lg:grid-cols-[1fr_2fr]">
        <Section title="Add leave"><LeaveForm /></Section>
        <div className="grid grid-cols-1 gap-4 *:min-w-0">
          {now.length > 0 && <Section title="Today" count={now.length}>{rows(now)}</Section>}
          <Section title="Coming up" count={next.length}>{next.length ? rows(next) : <p className="text-mute">No leave planned.</p>}</Section>
          {past.length > 0 && <details className="rounded-block pane p-4 sm:p-5"><summary className="min-h-8 cursor-pointer text-lead font-extrabold">Past year <span className="text-mute">({past.length})</span></summary>{rows(past)}</details>}
        </div>
      </div>
    </>
  );
}
