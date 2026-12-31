import { formatDay, monthGrid, runsOn } from "@/lib/schedule";
import { isAway, leaveName } from "@/lib/leave";
import { useApp } from "@/lib/store";
import type { ProjectTask } from "@/lib/tasks";
import type { Day, Leave, Shoot } from "@/lib/types";

/** Round cells on phones, cells with shoot names from tablet width. */
export function MonthGrid({ day, until = day, today, shoots, tasks = [], leaves = [], onPick }: { day: Day; until?: Day; today: Day; shoots: Shoot[]; tasks?: ProjectTask[]; leaves?: Leave[]; onPick: (day: Day) => void }) {
  const { users } = useApp();
  const days = monthGrid(day);
  // People whose account is gone are not away, they left.
  const away = leaves.flatMap((leave) => { const user = users.find((u) => u.id === leave.who); return user ? [{ ...leave, name: `${user.name.split(" ")[0]}: ${leaveName(leave).toLowerCase()}` }] : []; });
  return (
    <>
      <div aria-hidden className="mt-6 grid grid-cols-7 text-center text-tiny">
        {days.slice(0, 7).map((d) => <span key={d}>{formatDay(d, { weekday: "short" })}</span>)}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 md:gap-2">
        {days.map((date) => (
          <DayCell
            key={date}
            date={date}
            items={[...away.filter((leave) => isAway(leave, date)), ...shoots.filter((s) => runsOn(s, date)), ...tasks.flatMap(({ task }) => (task.due === date ? [{ id: task.id, name: `${task.title} due` }] : []))]}
            selected={date >= day && date <= until}
            isToday={date === today}
            dim={date.slice(0, 7) !== day.slice(0, 7)}
            onPick={onPick}
          />
        ))}
      </div>
    </>
  );
}

function DayCell({ date, items, selected, isToday, dim, onPick }: {
  date: Day; items: { id: string; name: string }[]; selected: boolean; isToday: boolean; dim: boolean; onPick: (day: Day) => void;
}) {
  const look = selected ? "bg-ink text-white" : items.length ? "bg-blue hover:bg-blue-soft" : "bg-ground hover:bg-well";
  return (
    <button
      type="button"
      onClick={() => onPick(date)}
      aria-pressed={selected}
      aria-current={isToday ? "date" : undefined}
      aria-label={`${formatDay(date, { weekday: "long", day: "numeric", month: "long" })}, ${items.map((item) => item.name).join(", ") || "nothing planned"}`}
      className={`aria-pressed:settle relative grid aspect-square min-w-0 place-items-center overflow-hidden rounded-full font-medium lg:transition-colors md:flex md:aspect-auto md:h-20 lg:h-24 md:flex-col md:items-stretch md:justify-start md:gap-1 md:rounded-xl md:p-2 md:text-left ${look} ${dim ? "opacity-35" : ""}`}
    >
      <span className={isToday ? "underline decoration-2 underline-offset-4" : ""}>{Number(date.slice(8))}</span>
      <span className={`absolute bottom-1.5 flex gap-1 md:hidden ${selected ? "text-white" : "text-ink"}`}>
        {items.slice(0, 3).map((item) => <span key={item.id} className="size-1 rounded-full bg-current" />)}
      </span>
      {items.slice(0, items.length > 2 ? 1 : 2).map((item) => <span key={item.id} className="hidden shrink-0 truncate text-tiny md:block">{item.name}</span>)}
      {items.length > 2 && <span className="hidden shrink-0 truncate text-tiny md:block">+{items.length - 1} more</span>}
    </button>
  );
}
