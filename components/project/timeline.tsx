"use client";

import { addDays, formatDates, minutesBetween } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { isLate, shortDay, stageLook } from "@/lib/tasks";
import type { Day, Shoot, Task } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { Section } from "../ui/section";

const days = (from: Day, to: Day) => minutesBetween(`${from}T00:00`, `${to}T00:00`) / 1440;

/** The project over time: the shoot first, then every task as a bar from its start to its deadline. */
export function Timeline({ shoot, onOpen }: { shoot: Shoot; onOpen: (taskId: string) => void }) {
  const { users, today } = useApp();
  const dated = shoot.tasks.filter((task) => task.start || task.due)
    .sort((a, b) => (a.start ?? a.due)!.localeCompare((b.start ?? b.due)!) || (a.due ?? "").localeCompare(b.due ?? ""));
  const undated = shoot.tasks.filter((task) => !task.start && !task.due);
  const all = [shoot.date, shoot.endDate, ...dated.flatMap((task) => [task.start, task.due])].filter((day) => day !== undefined).sort();
  const first = all[0];
  const total = days(first, all.at(-1)!) + 1;
  const place = (from: Day, to = from) => ({ left: `${(days(first, from) / total) * 100}%`, width: `${((days(from, to) + 1) / total) * 100}%` });
  // About five dates fit a phone.
  const step = Math.max(1, Math.ceil(total / 5));
  const marks = Array.from({ length: Math.ceil(total / step) }, (_, i) => addDays(first, i * step));
  const row = "grid gap-x-4 gap-y-2 py-4 lg:grid-cols-[16rem_1fr] lg:items-center";

  return (
    <Section title="Timeline">
      <div className={`${row} text-tiny text-mute`} aria-hidden>
        <span className="max-lg:hidden" />
        <div className="relative mr-11 h-4">{marks.map((day) => <span key={day} className="absolute whitespace-nowrap" style={{ left: place(day).left }}>{shortDay(day)}</span>)}</div>
      </div>
      <ul className="divide-y divide-line border-t border-line">
        <li className={row}>
          <span className="font-medium">Shoot <span className="block text-small font-normal text-mute">{formatDates(shoot, { day: "numeric", month: "short" })}</span></span>
          <div className="flex items-center gap-4"><Track today={today} first={first} total={total}><span className="absolute inset-y-0 min-w-2 rounded-full bg-ink" style={place(shoot.date, shoot.endDate)} /></Track><span className="w-7" /></div>
        </li>
        {dated.map((task) => (
          <li key={task.id} className={`relative ${row}`}>
            <TaskName task={task} onOpen={onOpen}>
              {task.start && `${shortDay(task.start)} to `}<span className={isLate(shoot, task, today) ? "font-medium text-alert" : ""}>{task.due ? shortDay(task.due) : "no deadline"}{isLate(shoot, task, today) && ", late"}</span>
            </TaskName>
            <div className="flex items-center gap-4">
              <Track today={today} first={first} total={total}>
                <span className={`absolute inset-y-0 min-w-2 rounded-full ${stageLook(shoot.stages, task.stage).tone}`} style={place((task.start ?? task.due)!, (task.due ?? task.start)!)} />
              </Track>
              <span className="w-7 shrink-0">{users.filter((user) => user.id === task.assignee).map((user) => <Avatar key={user.id} user={user} size={28} />)}</span>
            </div>
          </li>
        ))}
        {undated.map((task) => <li key={task.id} className={`relative ${row}`}><TaskName task={task} onOpen={onOpen}>No dates yet</TaskName></li>)}
      </ul>
      <p className="mt-4 text-small text-mute">The red line is today.</p>
    </Section>
  );
}

const TaskName = ({ task, onOpen, children }: { task: Task; onOpen: (id: string) => void; children: React.ReactNode }) => (
  <div className="min-w-0">
    <button type="button" onClick={() => onOpen(task.id)} className="block max-w-full text-left font-medium break-words underline-offset-4 after:absolute after:inset-0 hover:underline">{task.title}</button>
    <span className="text-small text-mute">{children}</span>
  </div>
);

function Track({ today, first, total, children }: { today: Day; first: Day; total: number; children: React.ReactNode }) {
  const at = days(first, today) + 0.5;
  return (
    <div className="relative h-4 min-w-0 flex-1 rounded-full bg-ground">
      {children}
      {first <= today && at <= total && <span aria-hidden className="absolute -inset-y-1 w-0.5 bg-alert" style={{ left: `${(at / total) * 100}%` }} />}
    </div>
  );
}
