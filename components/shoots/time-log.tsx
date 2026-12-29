"use client";

import { canLogTime, elapsed, formatDay } from "@/lib/schedule";
import { localNow, saveShoot, useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { button } from "../ui/styles";

export function TimeLog({ shoot }: { shoot: Shoot }) {
  const { me, now, today } = useApp();
  const logs = canLogTime(me, shoot);
  const live = shoot.startedAt && !shoot.endedAt;
  const undo = () => saveShoot(shoot.endedAt ? { ...shoot, endedAt: undefined } : { ...shoot, startedAt: undefined });
  const when = (stamp: string) => `${stamp.slice(11)}${stamp.slice(0, 10) === shoot.date ? "" : `, ${formatDay(stamp.slice(0, 10), { day: "numeric", month: "short" })}`}`;

  return (
    <section className={`rounded-block p-4 sm:p-5 ${live ? "bg-lime" : "bg-white"}`}>
      <h2 className="text-heading">{live ? "Shooting now" : shoot.endedAt ? "Shoot time" : "Not started"}</h2>
      {shoot.startedAt && <p className="mt-4 text-display">{elapsed(shoot, now)}</p>}
      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-ink bg-ink">
        {[["Start", shoot.startedAt, shoot.call], ["End", shoot.endedAt, shoot.wrap]].map(([label, stamp, plan]) => (
          <div key={label} className={`p-3 ${live ? "bg-lime" : "bg-white"}`}>
            <dt className="text-small">{label}</dt>
            <dd><span className="block text-heading">{stamp ? when(stamp) : "Not yet"}</span><span className="text-small opacity-70">Planned {plan}</span></dd>
          </div>
        ))}
      </dl>
      {logs && !shoot.startedAt && (
        <>
          <button disabled={shoot.date > today} onClick={() => saveShoot({ ...shoot, startedAt: localNow() })} className={`${button()} mt-4 w-full`}>Start shoot</button>
          {shoot.date > today && <p className="mt-2 text-small text-mute">You can start on {formatDay(shoot.date, { weekday: "long", day: "numeric", month: "long" })}.</p>}
        </>
      )}
      {logs && live && <button onClick={() => saveShoot({ ...shoot, endedAt: localNow() })} className={`${button()} mt-4 w-full`}>End shoot</button>}
      {logs && shoot.startedAt && <button onClick={undo} className="mt-2 min-h-11 w-full text-small underline underline-offset-4">{shoot.endedAt ? "Undo end" : "Undo start"}</button>}
    </section>
  );
}
