"use client";

import Link from "next/link";
import { useState } from "react";
import { addDays, formatDay, minutesBetween, shiftMonth } from "@/lib/schedule";
import type { Day, User } from "@/lib/types";
import { Avatar } from "../ui/avatar";
import { IconButton } from "../ui/icon-button";
import { Section } from "../ui/section";
import { Segmented } from "../ui/segmented";

export type Bar = { id: string; name: string; note: string; href: string; from: Day; to: Day; look: string; edge: string; people: User[] };
type Zoom = "week" | "month" | "year";

const days = (from: Day, to: Day) => minutesBetween(`${from}T00:00`, `${to}T00:00`) / 1440;

function rangeOf(zoom: Zoom, day: Day): { first: Day; last: Day; label: string; marks: { day: Day; label: string }[]; next: (n: number) => Day } {
  if (zoom !== "year") {
    // A month is five weeks from last week on, so what comes next is never cut off by the end of a month.
    const length = zoom === "week" ? 7 : 35;
    const weekday = (new Date(`${day}T00:00Z`).getUTCDay() + 6) % 7;
    const first = addDays(day, -weekday - (zoom === "week" ? 0 : 7));
    const last = addDays(first, length - 1);
    const short = (d: Day) => formatDay(d, { day: "numeric", month: "short" });
    return {
      first, last, label: `${short(first)} to ${short(last)}`, next: (n) => addDays(day, n * (zoom === "week" ? 7 : 28)),
      marks: Array.from({ length: zoom === "week" ? 7 : 5 }, (_, n) => addDays(first, zoom === "week" ? n : n * 7))
        .map((d) => ({ day: d, label: zoom === "week" ? formatDay(d, { weekday: "short" }) : short(d) })),
    };
  }
  const first = `${day.slice(0, 4)}-01-01`;
  return {
    first, last: `${day.slice(0, 4)}-12-31`, label: day.slice(0, 4), next: (n) => shiftMonth(first, n * 12),
    marks: Array.from({ length: 12 }, (_, i) => shiftMonth(first, i)).map((d) => ({ day: d, label: formatDay(d, { month: "narrow" }) })),
  };
}

/** Bars over a week, month or year, one row each. */
export function SpanChart({ bars, today }: { bars: Bar[]; today: Day }) {
  const [zoom, setZoom] = useState<Zoom>("month");
  const [day, setDay] = useState(today);
  const { first, last, label, marks, next } = rangeOf(zoom, day);
  const total = days(first, last) + 1;
  const at = (d: Day) => (days(first, d) / total) * 100;
  const shown = bars.filter((bar) => bar.from <= last && bar.to >= first);

  return (
    <Section title={label} aside={<span className="flex gap-2"><IconButton icon="left" label={`Earlier ${zoom}`} onClick={() => setDay(next(-1))} /><IconButton icon="right" label={`Later ${zoom}`} onClick={() => setDay(next(1))} /></span>}>
      <Segmented label="Show" value={zoom} onChange={setZoom} options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "year", label: "Year" }]} />
      <div className="relative mt-6">
        <div aria-hidden className="absolute inset-0 lg:left-48">
          {marks.map((mark) => <span key={mark.day} className="absolute inset-y-0 border-l border-dashed border-line pl-1 text-tiny text-mute" style={{ left: `${at(mark.day)}%` }}>{mark.label}</span>)}
          {first <= today && today <= last && <span className="absolute inset-y-0 w-0.5 bg-alert" style={{ left: `${at(today) + 50 / total}%` }} />}
        </div>
        <ul className="relative space-y-4 pt-8 pb-2">
          {shown.map((bar) => {
            const from = bar.from < first ? first : bar.from;
            const to = bar.to > last ? last : bar.to;
            const width = ((days(from, to) + 1) / total) * 100;
            return (
              <li key={bar.id}>
                <Link href={bar.href} className="group grid gap-1 lg:grid-cols-[11rem_1fr] lg:items-center lg:gap-4">
                  <span className="w-fit max-w-full truncate bg-white pr-2 font-medium underline-offset-4 group-hover:underline">{bar.name}</span>
                  <span className="relative block h-10">
                    <span className={`absolute inset-y-0 flex min-w-2 items-center justify-between gap-2 overflow-hidden rounded-lg border-l-4 px-2 text-small ${bar.look} ${bar.edge}`} style={{ left: `${at(from)}%`, width: `${width}%` }}>
                      {width > 30 && <span className="truncate">{bar.note}</span>}
                      {width > 45 && <span className="flex shrink-0 -space-x-2">{bar.people.slice(0, 3).map((user) => <Avatar key={user.id} user={user} size={26} />)}</span>}
                    </span>
                  </span>
                  <span className="sr-only">{bar.note}, {bar.from} to {bar.to}</span>
                </Link>
              </li>
            );
          })}
          {!shown.length && <li className="w-fit bg-white pr-4 text-mute">Nothing planned here.</li>}
        </ul>
      </div>
    </Section>
  );
}
