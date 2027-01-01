import { addDays, formatDay } from "@/lib/schedule";
import { isShort, leaveDates, leaveLook, leaveName } from "@/lib/leave";
import { spanOf, stageLook, type ProjectTask } from "@/lib/tasks";
import { useApp } from "@/lib/store";
import type { Day, Leave, Shoot } from "@/lib/types";
import { paintOf, type TimeBar } from "../ui/time-chart";

export const weekOf = (day: Day): Day[] => {
  const monday = addDays(day, -((new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
};

/** The seven days of a week, to pick one from. */
export function WeekDays({ week, day, onPick }: { week: Day[]; day: Day; onPick: (day: Day) => void }) {
  return (
    <div className="grid grid-cols-7 text-center">
      {week.map((d) => (
        <button key={d} type="button" aria-pressed={d === day} aria-label={formatDay(d, { weekday: "long", day: "numeric", month: "long" })} onClick={() => onPick(d)} className="flex min-h-12 min-w-0 flex-col items-center justify-center rounded-xl press text-tiny hover:bg-ground aria-pressed:glass-clear aria-pressed:font-extrabold">
          <span className="opacity-70">{formatDay(d, { weekday: "short" })}</span><span className="text-small font-medium">{Number(d.slice(8))}</span>
        </button>
      ))}
    </div>
  );
}

export type WeekBar = { id: string; name: string; note: string; href: string; from: Day; to: Day; look: string };

/** Leave, shoots and tasks that fall in the week, the first one first. */
export function barsOf(week: Day[], shoots: Shoot[], tasks: ProjectTask[], leaves: Leave[] = []): WeekBar[] {
  return [
    ...leaves.map((leave) => ({ id: leave.id, name: leaveName(leave), note: isShort(leave) ? `${leave.start} to ${leave.end}` : leaveDates(leave), href: "/leave", from: leave.from, to: leave.to, look: leaveLook(leave) })),
    ...shoots.map((shoot) => ({ id: shoot.id, name: shoot.name, note: `Shoot, ${shoot.call} to ${shoot.wrap}`, href: shoot.project ? `/shoots/${shoot.id}` : "/calendar", from: shoot.date, to: shoot.endDate, look: "bg-pink" })),
    ...tasks.flatMap(({ project, task }) => {
      const span = spanOf(task);
      return span ? [{ id: task.id, name: task.title, note: project.name, href: `/projects/${project.id}/board?task=${task.id}`, from: span[0], to: span[1], look: stageLook(project.stages, task.stage).bar }] : [];
    }),
  ].filter((bar) => bar.from <= week[6] && bar.to >= week[0]).sort((a, b) => a.from.localeCompare(b.from));
}

/** The same bars for a chart, in the row of whoever they are for. */
export const chartBars = (row: string, bars: WeekBar[]): TimeBar[] => bars.map(({ look, id, to, ...bar }) => ({ ...bar, id: `${row} ${id}`, row, to: addDays(to, 1), paint: paintOf(look) }));

export function WeekLegend() {
  const { films } = useApp();
  return (
    <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-tiny text-mute">
      {[["bg-violet", "Leave"], ["bg-violet-soft", "Leave pending"], ...(films ? [["bg-pink", "Shoot"]] : []), ["bg-well", "To do"], ["bg-blue", "Under way"], ["bg-amber", "With the client"], ["bg-green", "Finished"]].map(([look, label]) => <span key={label} className="flex items-center gap-2"><span className={`h-3 w-5 rounded ${look}`} />{label}</span>)}
    </p>
  );
}
