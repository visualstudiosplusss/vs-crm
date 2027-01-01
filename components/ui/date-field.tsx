"use client";

import { useEffect, useId, useRef, useState } from "react";
import { addDays, formatDay, monthGrid, shiftMonth } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import type { Day } from "@/lib/types";
import { Icon } from "./icon";
import { IconButton } from "./icon-button";
import { chip, field } from "./styles";

const WIDTH = 336, HEIGHT = 420, GAP = 8;
const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

type Limits = { min?: Day; max?: Day; /** Lets the date be taken away again. */ clear?: boolean };

/** A button that opens a month to pick a day from: beside it on desktop, at the bottom of the screen on phones. */
export function DatePicker({ value, onPick, min, max, clear, className, children, ...label }: Limits & {
  value: Day | ""; onPick: (day: Day | "") => void; className: string; children: React.ReactNode; "aria-label"?: string; "aria-labelledby"?: string; id?: string;
}) {
  const { today } = useApp();
  const panelId = useId();
  const panel = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(today);
  const allowed = (day: Day) => (!min || day >= min) && (!max || day <= max);

  // The day the arrow keys are on has the focus.
  useEffect(() => { if (open) panel.current?.querySelector<HTMLButtonElement>(`[data-day="${at}"]`)?.focus({ preventScroll: true }); }, [open, at]);
  // The month does not move along with the page, so it closes when that scrolls.
  useEffect(() => {
    if (!open || innerWidth < 640) return;
    const close = () => panel.current?.hidePopover();
    addEventListener("scroll", close, true);
    return () => removeEventListener("scroll", close, true);
  }, [open]);

  function place(opening: boolean) {
    setOpen(opening);
    if (!opening) return;
    setAt(value || (allowed(today) ? today : min ?? max!));
    const box = button.current!.getBoundingClientRect(), style = panel.current!.style, wide = innerWidth >= 640;
    const below = box.bottom + GAP + HEIGHT <= innerHeight;
    style.left = wide ? `${Math.max(GAP, Math.min(box.left, innerWidth - WIDTH - GAP))}px` : "";
    style.top = wide ? `${Math.max(GAP, below ? box.bottom + GAP : box.top - GAP - HEIGHT)}px` : "";
  }
  const pick = (day: Day | "") => { onPick(day); panel.current?.hidePopover(); };

  return (
    <>
      <button ref={button} type="button" popoverTarget={panelId} aria-haspopup="dialog" className={className} {...label}>{children}</button>
      <div
        ref={panel} id={panelId} popover="auto" role="dialog" aria-label="Pick a day"
        onBeforeToggle={(e) => place(e.newState === "open")}
        // Cards that hold this can be dragged and have keys of their own.
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          e.stopPropagation();
          // Only the month closes, not the window it was opened from.
          if (e.key === "Escape") { e.preventDefault(); panel.current?.hidePopover(); button.current?.focus(); }
          const step = STEPS[e.key];
          if (!step || !(e.target as HTMLElement).dataset.day) return;
          e.preventDefault();
          if (allowed(addDays(at, step))) setAt(addDays(at, step));
        }}
        className="fixed m-0 rounded-[1.75rem] border-[1.5px] border-line bg-white p-4 text-ink shadow-[0_12px_40px_rgb(0_0_0/0.16)] backdrop:bg-ink/10 max-sm:inset-x-2 max-sm:top-auto max-sm:bottom-[calc(0.5rem+env(safe-area-inset-bottom))] max-sm:w-auto sm:w-84 sm:backdrop:bg-transparent"
      >
        {open && (
          <>
            <div className="flex items-center justify-between pl-2">
              <p aria-live="polite" className="text-heading">{formatDay(at, { month: "long" })} <span className="text-mute">{at.slice(0, 4)}</span></p>
              <span className="flex">
                <IconButton look="bare" icon="left" label="Previous month" onClick={() => setAt(shiftMonth(at, -1))} />
                <IconButton look="bare" icon="right" label="Next month" onClick={() => setAt(shiftMonth(at, 1))} />
              </span>
            </div>
            <div className="mt-3 grid grid-cols-7 justify-items-center gap-y-1">
              {monthGrid(at).slice(0, 7).map((day) => <span key={day} aria-hidden className="pb-1 text-tiny text-mute">{formatDay(day, { weekday: "short" })}</span>)}
              {monthGrid(at).map((day) => (
                <button
                  key={day} type="button" data-day={day} tabIndex={day === at ? 0 : -1} disabled={!allowed(day)} onClick={() => pick(day)}
                  aria-pressed={day === value} aria-current={day === today ? "date" : undefined}
                  aria-label={formatDay(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  className={`grid size-10 place-items-center rounded-full font-medium transition-colors hover:bg-blue-soft aria-pressed:bg-ink aria-pressed:text-white aria-[current]:underline aria-[current]:decoration-2 aria-[current]:underline-offset-4 disabled:pointer-events-none disabled:opacity-25 ${day.slice(0, 7) === at.slice(0, 7) ? "" : "text-mute opacity-60"}`}
                >{Number(day.slice(8))}</button>
              ))}
            </div>
            <div className="mt-3 flex justify-between">
              <button type="button" disabled={!allowed(today)} onClick={() => pick(today)} className={`${chip} disabled:opacity-40`}>Today</button>
              {clear && value && <button type="button" onClick={() => pick("")} className={chip}>Clear</button>}
            </div>
          </>
        )}
      </div>
    </>
  );
}

/** A date in a form, with its label above it. With a `name` it is sent along with the form. */
export function DateField({ label, name, value, onPick, ...limits }: Limits & { label: string; name?: string; value?: Day; onPick?: (day: Day) => void }) {
  const [own, setOwn] = useState<Day | "">(value ?? "");
  const day = onPick ? value ?? "" : own, id = useId();
  return (
    <div className="min-w-0">
      <span id={id} className="mb-2 block text-small font-medium">{label}</span>
      <DatePicker {...limits} id={`${id}b`} aria-labelledby={`${id} ${id}b`} value={day} onPick={onPick ?? setOwn} className={`${field} flex items-center justify-between gap-2 text-left`}>
        <span className={`truncate ${day ? "" : "text-mute"}`}>{day ? formatDay(day, { day: "numeric", month: "short", year: "numeric" }) : "Pick a day"}</span><Icon name="calendar" size={18} />
      </DatePicker>
      {name && <input type="hidden" name={name} value={day} />}
    </div>
  );
}
