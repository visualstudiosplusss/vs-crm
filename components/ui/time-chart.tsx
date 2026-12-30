"use client";

import "vis-timeline/styles/vis-timeline-graph2d.min.css";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { DataItem, Timeline, TimelineOptions } from "vis-timeline/standalone";
import { useApp } from "@/lib/store";
import type { Day, Stamp } from "@/lib/types";

export type TimeRow = { id: string; label?: React.ReactNode; heading?: boolean };
/** `to` is the moment it ends, so for whole days that is the day after the last one. `paint` is any CSS background. */
export type TimeBar = { id: string; row: string; from: Day | Stamp; to: Day | Stamp; name: string; note?: string; paint: string; href?: string; onOpen?: () => void };

/** The colour behind a class like "bg-pink", for charts that need the colour itself. */
export const paintOf = (look: string) => `var(--color-${look.replace("bg-", "")})`;

type Props = {
  label: string; rows: TimeRow[]; bars: TimeBar[];
  /** What is in view: so many days from here, and on phones maybe fewer. */
  from: Day | Stamp; days: number; phoneDays?: number;
  /** Lets people drag to earlier and later days. */
  moves?: boolean;
  /** For charts that have their own row of days above them. */
  noAxis?: boolean;
  picked?: Day;
};

// Our dates and times have no zone, so the chart is told they are all UTC.
const at = (when: string) => new Date(when.length > 10 ? `${when}Z` : `${when}T00:00Z`);

/** Every timeline in the app: bars over days or hours, drawn by vis-timeline. It loads only where one is shown. */
export function TimeChart({ label, rows, bars, from, days, phoneDays = days, moves = false, noAxis = false, picked }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { now } = useApp();
  const [chart, setChart] = useState<Timeline>();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let made: Timeline | undefined, gone = false;
    import("vis-timeline/standalone").then((vis) => {
      if (gone || !box.current) return;
      // The package's types leave this one out.
      const { moment } = vis as unknown as { moment: { utc: NonNullable<TimelineOptions["moment"]> } };
      made = new vis.Timeline(box.current, [], {
        moment: moment.utc, orientation: "top", selectable: false, zoomable: false, moveable: moves,
        showMinorLabels: !noAxis, showMajorLabels: !noAxis, showTooltips: false, groupOrder: "order", order: (a: { order: number }, b: { order: number }) => a.order - b.order,
        margin: { item: { horizontal: 0, vertical: 4 }, axis: 6 },
      });
      setChart(made);
    }).catch(() => setFailed(true));
    return () => { gone = true; made?.destroy(); };
  }, [moves, noAxis]);

  // The names at the side are ours, so they can have links and faces. Each is put in an element the chart places.
  const ids = rows.map((row) => row.id).join("|");
  const sides = useMemo(() => new Map(chart ? ids.split("|").map((id) => [id, document.createElement("div")]) : []), [chart, ids]);

  useEffect(() => {
    if (!chart) return;
    const open = (bar?: TimeBar) => { if (bar?.onOpen) bar.onOpen(); else if (bar?.href) router.push(bar.href); };
    chart.setData({
      groups: rows.map((row, order) => ({ id: row.id, content: sides.get(row.id)!, order, className: row.heading ? "time-heading" : "" })),
      // Elements are fine as content, whatever the types say. Names go in as text, never as HTML.
      items: [
        ...bars.map((bar, order) => {
          const text = document.createElement("div");
          text.title = [bar.name, bar.note].filter(Boolean).join(", ");
          for (const words of [bar.name, bar.note]) if (words) text.appendChild(document.createElement("span")).textContent = words;
          if (bar.href || bar.onOpen) {
            text.tabIndex = 0;
            text.setAttribute("role", "link");
            text.onkeydown = (event) => { if (event.key === "Enter") open(bar); };
          }
          return { id: bar.id, group: bar.row, content: text as unknown as string, start: at(bar.from), end: at(bar.to), type: "range", style: `--bar:${bar.paint}`, order };
        }),
        ...(picked ? [{ id: "picked", content: "", start: at(picked), end: new Date(at(picked).getTime() + 86_400_000), type: "background", order: -1 }] : []),
      ] as DataItem[],
    });
    // The chart tells a tap from a drag.
    const click = ({ item }: { item: string | null }) => open(bars.find((bar) => bar.id === item));
    chart.on("click", click);
    return () => chart.off("click", click);
  }, [chart, rows, bars, sides, picked, router]);

  useEffect(() => { chart?.setCurrentTime(at(now)); }, [chart, now]);
  useEffect(() => {
    if (!chart) return;
    const start = at(from), length = innerWidth < 768 ? phoneDays : days;
    chart.setWindow(start, new Date(start.getTime() + length * 86_400_000), { animation: false });
  }, [chart, from, days, phoneDays]);

  return (
    <div role="group" aria-label={label} className={`time-chart ${noAxis ? "time-clip" : ""}`}>
      <div ref={box} />
      {!chart && <p className="py-4 text-small text-mute">{failed ? "The timeline did not load. Open this page again." : "Loading…"}</p>}
      {chart && rows.map((row) => { const side = sides.get(row.id); return side && createPortal(row.label, side, row.id); })}
    </div>
  );
}
