"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, formatDay, minutesBetween, shiftMonth } from "@/lib/schedule";
import type { Day, User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { IconButton } from "../ui/icon-button";
import { Section } from "../ui/section";
import { Segmented } from "../ui/segmented";
import { paintOf, TimeChart } from "../ui/time-chart";

export type Bar = { id: string; name: string; note: string; href: string; from: Day; to: Day; look: string; people: User[] };
type Zoom = "week" | "month" | "year";

const days = (from: Day, to: Day) => minutesBetween(`${from}T00:00`, `${to}T00:00`) / 1440;

function rangeOf(zoom: Zoom, day: Day): { first: Day; last: Day; label: string; next: (n: number) => Day } {
  if (zoom !== "year") {
    // A month is five weeks from last week on, so what comes next is never cut off by the end of a month.
    const length = zoom === "week" ? 7 : 35;
    const weekday = (new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7;
    const first = addDays(day, -weekday - (zoom === "week" ? 0 : 7));
    const last = addDays(first, length - 1);
    const short = (d: Day) => formatDay(d, { day: "numeric", month: "short" });
    return {
      first, last, label: `${short(first)} to ${short(last)}`, next: (n) => addDays(day, n * (zoom === "week" ? 7 : 28)),
    };
  }
  const first = `${day.slice(0, 4)}-01-01`;
  return {
    first, last: `${day.slice(0, 4)}-12-31`, label: day.slice(0, 4), next: (n) => shiftMonth(first, n * 12),
  };
}

/** Bars over a week, month or year, one row each. */
export function SpanChart({ bars, today }: { bars: Bar[]; today: Day }) {
  const [zoom, setZoom] = useState<Zoom>("month");
  const [day, setDay] = useState(today);
  const { first, last, label, next } = rangeOf(zoom, day);
  const shown = bars.filter((bar) => bar.from <= last && bar.to >= first);

  return (
    <Section fit className="lg:h-full" title={label} aside={<span className="flex gap-2"><IconButton icon="left" label={`Earlier ${zoom}`} onClick={() => setDay(next(-1))} /><IconButton icon="right" label={`Later ${zoom}`} onClick={() => setDay(next(1))} /></span>}>
      <Segmented label="Show" value={zoom} onChange={setZoom} options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "year", label: "Year" }]} />
      <div className="mt-4">
        {shown.length ? (
          <TimeChart label={label} from={first} days={days(first, last) + 1}
            rows={shown.map((bar) => ({ id: bar.id, label: (
              <div className="flex min-h-13 w-28 items-center gap-2 pr-2 text-small lg:w-48">
                <Link href={bar.href} className="min-w-0 flex-1 truncate font-medium hover:underline">{bar.name}</Link>
                <span className="flex shrink-0 -space-x-2 max-lg:hidden">{bar.people.slice(0, 3).map((user) => <Avatar key={user.id} user={user} size={24} />)}</span>
              </div>
            ) }))}
            bars={shown.map((bar) => ({ id: bar.id, row: bar.id, from: bar.from, to: addDays(bar.to, 1), name: bar.note, paint: paintOf(bar.look), href: bar.href }))} />
        ) : <p className="text-mute">Nothing planned here.</p>}
      </div>
    </Section>
  );
}
