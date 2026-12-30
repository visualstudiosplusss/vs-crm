import Link from "next/link";
import { addDays, canPickKit } from "@/lib/schedule";
import { shortDay } from "@/lib/tasks";
import type { Day, Shoot, User } from "@/lib/types";
import { Icon } from "../ui/icon";
import { tile } from "../ui/styles";

/** Shoots nobody picked kit for. Managers see all of them, crew only the ones they pick for. */
export function MissingList({ gaps, users, me, today }: { gaps: Shoot[]; users: User[]; me: User; today: Day }) {
  return (
      <ul className="grid grid-cols-1 gap-2.5">
        {gaps.map((shoot) => {
          const picks = canPickKit(me, shoot);
          const camera = users.find((user) => user.id === shoot.crew.camera);
          const day = shoot.date <= today ? "Today" : shoot.date === addDays(today, 1) ? "Tomorrow" : shortDay(shoot.date);
          return (
            <li key={shoot.id}>
              <Link href={`/shoots/${shoot.id}${picks ? "/kit" : ""}`} className={tile}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate leading-tight font-semibold">{shoot.name}</span>
                  <span className="mt-0.5 block truncate text-small text-mute">{picks ? "Pick the kit" : camera ? `${camera.name.split(" ")[0]} picks it` : "No camera person yet"}</span>
                </span>
                {/* Amber when it is today or tomorrow. */}
                <span className={`shrink-0 text-small ${shoot.date <= addDays(today, 1) ? "rounded-lg bg-amber-soft px-2 py-1 text-tiny font-medium text-[#8f5c00]" : "text-mute"}`}>{day}</span>
                <span className="shrink-0 text-mute"><Icon name="next" size={14} /></span>
              </Link>
            </li>
          );
        })}
      </ul>
  );
}
