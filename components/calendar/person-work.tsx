import { formatDay, runsOn } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import { isAway } from "@/lib/leave";
import { isDone, spanOf, type ProjectTask } from "@/lib/tasks";
import type { Day, Leave, Shoot } from "@/lib/types";
import { TaskRows } from "../project/task-rows";
import { DayTimeline } from "../shoots/day-timeline";
import { Empty } from "../ui/empty";
import { TimeChart } from "../ui/time-chart";
import { barsOf, chartBars, WeekDays, WeekLegend, weekOf } from "./week";

/** The week around `day`, shoots and tasks together, then what is on that day. */
export function PersonWork({ day, shoots, tasks, leaves, onPick }: { day: Day; shoots: Shoot[]; tasks: ProjectTask[]; leaves: Leave[]; onPick: (day: Day) => void }) {
  const { everyone: users, now } = useApp();
  const week = weekOf(day);
  const bars = barsOf(week, shoots, tasks, leaves);
  const open = tasks.filter(({ project, task }) => !isDone(project, task));
  const dayShoots = shoots.filter((shoot) => runsOn(shoot, day));
  const dayTasks = open.filter(({ task }) => { const span = spanOf(task); return span && span[0] <= day && day <= span[1]; });
  const undated = open.filter(({ task }) => !spanOf(task));

  return (
    <>
      <WeekDays week={week} day={day} onPick={onPick} />
      <div className="mt-2">{bars.length ? <TimeChart label="This week" noAxis from={week[0]} days={7} picked={day} rows={[{ id: "own" }]} bars={chartBars("own", bars)} /> : <p className="py-2 text-small text-mute">Nothing planned this week.</p>}</div>
      <WeekLegend />
      <h3 className="mt-6 mb-2 border-t border-line pt-4 font-medium">On {formatDay(day, { weekday: "long" })}</h3>
      {dayShoots.length > 0 && <DayTimeline date={day} shoots={dayShoots} users={users} now={now} />}
      {dayTasks.length > 0 && <TaskRows tasks={dayTasks} />}
      {!dayShoots.length && !dayTasks.length && !leaves.some((leave) => isAway(leave, day)) && <Empty>Nothing on this day.</Empty>}
      {undated.length > 0 && <><h3 className="mt-6 mb-2 border-t border-line pt-4 font-medium">No date yet</h3><TaskRows tasks={undated} /></>}
    </>
  );
}
