import { formatDay, shiftMonth } from "@/lib/schedule";
import type { ProjectTask } from "@/lib/tasks";
import type { Day, Leave, Shoot } from "@/lib/types";
import { Headline } from "../ui/headline";
import { Icon } from "../ui/icon";
import { MonthGrid } from "./month-grid";

const monthButton = "grid h-11 min-w-11 place-items-center rounded-full glass-clear press text-small font-medium";

/** A month to pick a day from. Days with one of `shoots`, or on which one of `tasks` is due, are blue, the picked day black. */
export function MonthCard({ day, until, today, shoots, tasks, leaves, onPick }: {
  day: Day; until?: Day; today: Day; shoots: Shoot[]; tasks?: ProjectTask[]; leaves?: Leave[]; onPick: (day: Day) => void;
}) {
  return (
    <section className="rounded-block pane p-4 sm:p-6">
      <div className="flex items-start justify-between gap-2 pt-2">
        <div key={day.slice(0, 7)} className="rise min-w-0"><Headline as="h2" size="text-title" sub={day.slice(0, 4)}>{formatDay(day, { month: "long" })}</Headline></div>
        <div className="flex shrink-0 gap-1">
          <button type="button" onClick={() => onPick(shiftMonth(day, -1))} aria-label="Previous month" className={monthButton}><Icon name="left" size={20} /></button>
          <button type="button" onClick={() => onPick(today)} className={`${monthButton} px-3 sm:px-4`}>Today</button>
          <button type="button" onClick={() => onPick(shiftMonth(day, 1))} aria-label="Next month" className={monthButton}><Icon name="right" size={20} /></button>
        </div>
      </div>
      <MonthGrid day={day} until={until} today={today} shoots={shoots} tasks={tasks} leaves={leaves} onPick={onPick} />
    </section>
  );
}
