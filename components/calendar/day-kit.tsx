import Link from "next/link";
import { KIT, KIT_CATEGORIES } from "@/lib/kit";
import { takenKit } from "@/lib/schedule";
import type { Day, Shoot } from "@/lib/types";
import { list, textLink } from "../ui/styles";

/** Which kit is in and which is out on a day. */
export function DayKit({ shoots, day }: { shoots: Shoot[]; day: Day }) {
  const taken = takenKit(shoots, day);
  return (
    <>
      <p className="mb-5 text-heading">{KIT.length - taken.size} of {KIT.length} available</p>
      {KIT_CATEGORIES.map((category) => (
        <div key={category} className="mb-5">
          <h3 className="text-small text-mute">{category}</h3>
          <ul className={list}>
            {KIT.filter((item) => item.category === category).map((item) => {
              const shoot = taken.get(item.id);
              return (
                <li key={item.id} className="flex min-h-11 items-center justify-between gap-3">
                  <span className={shoot ? "text-mute line-through" : "font-medium"}>{item.name}</span>
                  {shoot && <Link href={`/shoots/${shoot.id}`} className={textLink}>{shoot.code}</Link>}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </>
  );
}
