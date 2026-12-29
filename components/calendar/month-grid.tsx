import { formatDay, monthGrid, runsOn } from "@/lib/schedule";
import type { Day, Shoot } from "@/lib/types";

/** Round cells on phones, cells with shoot names from tablet width. */
export function MonthGrid({ day, until = day, today, shoots, onPick }: { day: Day; until?: Day; today: Day; shoots: Shoot[]; onPick: (day: Day) => void }) {
  const days = monthGrid(day);
  return (
    <>
      <div aria-hidden className="mt-6 grid grid-cols-7 text-center text-tiny">
        {days.slice(0, 7).map((d) => <span key={d}>{formatDay(d, { weekday: "short" })}</span>)}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-1 md:gap-1.5">
        {days.map((date) => (
          <DayCell
            key={date}
            date={date}
            shoots={shoots.filter((s) => runsOn(s, date))}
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

function DayCell({ date, shoots, selected, isToday, dim, onPick }: {
  date: Day; shoots: Shoot[]; selected: boolean; isToday: boolean; dim: boolean; onPick: (day: Day) => void;
}) {
  const look = selected ? "bg-white" : shoots.length ? "bg-ink text-white" : "bg-lilac-deep/60 hover:bg-lilac-deep";
  return (
    <button
      type="button"
      onClick={() => onPick(date)}
      aria-pressed={selected}
      aria-current={isToday ? "date" : undefined}
      aria-label={`${formatDay(date, { weekday: "long", day: "numeric", month: "long" })}, ${shoots.length} shoots`}
      className={`aria-pressed:settle relative grid aspect-square min-w-0 place-items-center overflow-hidden rounded-full font-medium lg:transition-colors md:flex md:aspect-auto md:h-24 md:flex-col md:items-stretch md:justify-start md:gap-1 md:rounded-xl md:p-2 md:text-left ${look} ${dim ? "opacity-35" : ""}`}
    >
      <span className={isToday ? "underline decoration-2 underline-offset-4" : ""}>{Number(date.slice(8))}</span>
      <span className={`absolute bottom-1.5 flex gap-0.5 md:hidden ${selected ? "text-ink" : "text-lime"}`}>
        {shoots.slice(0, 3).map((s) => <span key={s.id} className="size-1 rounded-full bg-current" />)}
      </span>
      {shoots.slice(0, 2).map((s) => <span key={s.id} className="hidden truncate text-tiny md:block">{s.name}</span>)}
      {shoots.length > 2 && <span className="hidden text-tiny md:block">+{shoots.length - 2} more</span>}
    </button>
  );
}
