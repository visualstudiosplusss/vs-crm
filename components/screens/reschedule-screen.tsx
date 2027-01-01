"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { leaveDates, leaveLook, leaveName, leaveOf } from "@/lib/leave";
import { busyPeople, addDays, crewOf, dayCount, daysLeft, earliestMove, formatDates, formatDay, moveTo, takenKit } from "@/lib/schedule";
import { save, useApp } from "@/lib/store";
import type { Day, Shoot } from "@/lib/types";
import { MonthCard } from "../calendar/month-card";
import { WithShoot } from "../shoots/with-shoot";
import { DateField } from "../ui/date-field";
import { FloatingAction } from "../ui/floating-action";
import { Icon } from "../ui/icon";
import { Labelled } from "../ui/labelled";
import { PageHeader } from "../ui/page-header";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { button, field, list } from "../ui/styles";
import { TopBar } from "../ui/top-bar";
import { ManagersOnly } from "./shoot-form-screens";

const pickDates = ({ date, endDate }: Shoot) => ({ date, endDate });
const long = { weekday: "short", day: "numeric", month: "short" } as const;

export function RescheduleScreen({ id }: { id: string }) {
  return <ManagersOnly rule="shoots"><WithShoot id={id} editing>{(shoot) => <Reschedule shoot={shoot} />}</WithShoot></ManagersOnly>;
}

function Reschedule({ shoot }: { shoot: Shoot }) {
  const { users, booked: shoots, leaves, kit, today } = useApp();
  const router = useRouter();
  const [draft, setDraft] = useState<Shoot>(() => daysLeft(shoot, today));
  const [saving, setSaving] = useState(false);
  const [refusal, setRefusal] = useState("");
  const back = `/shoots/${shoot.id}`;

  const left = daysLeft(shoot, today);
  const started = shoot.logs.length > 0;
  const earliest = earliestMove(shoot, today);

  const crew = crewOf(shoot, users);
  const busy = busyPeople(shoots, draft.date, draft.endDate, shoot.id);
  const taken = takenKit(shoots, draft.date, draft.endDate, shoot.id);
  const clashes = crew.filter((user) => busy.has(user.id));
  const lostKit = kit.filter((item) => shoot.kit.includes(item.id) && taken.has(item.id));
  // Marked days in the month: someone on this crew is on another shoot or on leave.
  const crewShoots = shoots.filter((s) => s.id !== shoot.id && crew.some((user) => busyPeople([s], s.date).has(user.id)));

  const same = !left.extra && draft.date === left.date && draft.endDate === left.endDate && draft.call === shoot.call && draft.wrap === shoot.wrap;
  const problem = same ? "" : draft.date < earliest && draft.date !== left.date ? `Pick ${formatDay(earliest, long)} or a later day.` : draft.wrap <= draft.call ? "The end time must be after the start time." : dayCount(draft) > 31 ? "A shoot can last up to 31 days." : "";

  const move = async () => {
    setSaving(true);
    const { error } = await save({ do: "reschedule", id: shoot.id, date: draft.date, endDate: draft.endDate, call: draft.call, wrap: draft.wrap });
    setSaving(false);
    setRefusal(error ?? "");
    if (!error) router.push(back);
  };
  // Another first day keeps the length, so the last day moves along.
  const start = (date: Day) => setDraft({ ...draft, ...pickDates(moveTo(draft, date)) });
  const time = (key: "call" | "wrap", label: string) => (
    <Labelled label={label}>
      <input type="time" value={draft[key]} onChange={(e) => e.target.value && setDraft({ ...draft, [key]: e.target.value })} className={field} />
    </Labelled>
  );

  return (
    <>
      <TopBar back={back} backLabel={shoot.name} />
      <PageHeader title="Change dates" sub={shoot.name}>
        <p className="mt-4 lg:mt-0">{left.extra ? `Every planned day of ${shoot.name} is used. Pick a day to add.` : `${shoot.name}, ${started ? "days left" : "now"} ${formatDates(left, long)}, ${shoot.call} to ${shoot.wrap}.`}</p>
        {started && <p className="mt-1 text-small text-mute">Days already shot keep their recorded times.</p>}
        <p className="mt-1 text-small text-mute">On blue days, someone in this crew is on another shoot or on leave.</p>
      </PageHeader>
      <div className="grid gap-4 grid-cols-1 lg:grid-cols-2">
        <MonthCard day={draft.date} until={draft.endDate} today={today} shoots={crewShoots} leaves={leaves.filter((leave) => leave.status !== "declined" && crew.some((user) => user.id === leave.who))} onPick={start} />
        <Section title={formatDates(draft, long)}>
          <div className="mb-4 grid grid-cols-2 gap-4">
            <DateField label="First day" value={draft.date} min={earliest} onPick={start} />
            <DateField label="Last day" value={draft.endDate} min={draft.date} max={addDays(draft.date, 30)} onPick={(endDate) => setDraft({ ...draft, endDate })} />
          </div>
          <div className="grid grid-cols-2 gap-4">{time("call", "Daily start")}{time("wrap", "Daily end")}</div>
          {(problem || refusal) && <p role="alert" className="mt-4 text-small text-red">{problem || refusal}</p>}
          <ul className={`mt-4 ${list}`}>
            {crew.map((user) => {
              const other = busy.get(user.id), leave = leaveOf(leaves, user.id, draft.date, draft.endDate);
              return (
                <li key={user.id}>
                  <Person user={user} detail={other ? `On ${other.name}, ${formatDates(other, { day: "numeric", month: "short" })}` : leave && leaveDates(leave)}>
                    <span className={`shrink-0 rounded-full px-2 py-1 text-tiny font-medium ${other ? "border border-red text-red" : leave ? leaveLook(leave) : "bg-green"}`}>{other ? "Busy" : leave ? leaveName(leave) : "Free"}</span>
                  </Person>
                </li>
              );
            })}
          </ul>
          {lostKit.length > 0 && <p className="mt-4 text-small text-red">Already out on these days, so it comes off this shoot: {lostKit.map((item) => item.name).join(", ")}.</p>}
        </Section>
      </div>
      <FloatingAction>
        {clashes.length > 0 && !same && !problem ? (
          <Link href={`${back}/edit?${new URLSearchParams({ date: draft.date, until: draft.endDate, call: draft.call, wrap: draft.wrap })}#crew`} className={`${button()} w-full`}><Icon name="people" size={20} /> Change crew for these dates</Link>
        ) : (
          <button disabled={same || !!problem || saving} onClick={move} className={`${button()} w-full disabled:opacity-100 disabled:text-mute`}><Icon name="reschedule" size={20} /> {same ? "Nothing changed yet" : left.extra ? "Add shoot day" : "Save dates"}</button>
        )}
      </FloatingAction>
    </>
  );
}
