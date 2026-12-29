import Link from "next/link";
import { addDays, formatDay, runsOn } from "@/lib/schedule";
import type { Day, Shoot } from "@/lib/types";

export function WeekStrip({ today, shoots }: { today: Day; shoots: Shoot[] }) {
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  return (
    <ul aria-label="Next seven days" className="grid grid-cols-7 gap-1">
      {week.map((day) => {
        const count = shoots.filter((s) => runsOn(s, day)).length;
        const isToday = day === today;
        return (
          <li key={day}>
            <Link
              href={`/calendar?date=${day}`}
              aria-label={`${formatDay(day, { weekday: "long", day: "numeric", month: "long" })}, ${count} shoots`}
              className={`flex flex-col items-center gap-1 rounded-block py-3 lg:transition-colors ${isToday ? "bg-ink text-white" : "bg-white hover:bg-lilac"}`}
            >
              <span className="text-tiny opacity-70">{formatDay(day, { weekday: "short" })}</span>
              <span className="text-heading">{Number(day.slice(8))}</span>
              <span className="flex h-1.5 gap-0.5">
                {Array.from({ length: Math.min(3, count) }, (_, n) => (
                  <span key={n} className={`size-1.5 rounded-full ${isToday ? "bg-lime" : "bg-ink"}`} />
                ))}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
