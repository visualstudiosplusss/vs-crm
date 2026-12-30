import { formatDay, shiftMonth } from "@/lib/schedule";
import type { ProjectTask } from "@/lib/tasks";
import type { Day, Shoot } from "@/lib/types";
import { Headline } from "../ui/headline";
import { Icon } from "../ui/icon";
import { MonthGrid } from "./month-grid";

const monthButton = "grid h-11 min-w-11 place-items-center rounded-full bg-well text-small font-medium lg:transition-colors hover:bg-ink hover:text-white";

/** A month to pick a day from. Days with one of `shoots`, or on which one of `tasks` is due, are blue, the picked day black. */
export function MonthCard({ day, until, today, shoots, tasks, onPick }: {
  day: Day; until?: Day; today: Day; shoots: Shoot[]; tasks?: ProjectTask[]; onPick: (day: Day) => void;
}) {
  return (
    <section className="rounded-block pane p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-2 pt-2">
        <div key={day.slice(0, 7)} className="rise"><Headline as="h2" size="text-title" sub={day.slice(0, 4)}>{formatDay(day, { month: "long" })}</Headline></div>
        <div className="flex gap-1">
          <button type="button" onClick={() => onPick(shiftMonth(day, -1))} aria-label="Previous month" className={monthButton}><Icon name="left" size={20} /></button>
          <button type="button" onClick={() => onPick(today)} className={`${monthButton} px-4`}>Today</button>
          <button type="button" onClick={() => onPick(shiftMonth(day, 1))} aria-label="Next month" className={monthButton}><Icon name="right" size={20} /></button>
        </div>
      </div>
      <MonthGrid day={day} until={until} today={today} shoots={shoots} tasks={tasks} onPick={onPick} />
    </section>
  );
}
