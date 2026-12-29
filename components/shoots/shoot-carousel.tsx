import { useRef } from "react";
import { statusOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { IconButton } from "../ui/icon-button";
import { FolderCard } from "./folder-card";

/** Shoots as folder cards to swipe through, live ones in lime. Desktop gets arrows. */
export function ShootCarousel({ label, shoots }: { label: string; shoots: Shoot[] }) {
  const { users, now, today } = useApp();
  const track = useRef<HTMLUListElement>(null);
  const move = (cards: number) => {
    const list = track.current;
    if (list) list.scrollBy({ left: cards * list.firstElementChild!.clientWidth });
  };

  return (
    <div className="mt-4">
      {/* Runs to the screen edges on phones, so the next card shows it can be swiped. */}
      <ul ref={track} aria-label={label} className="-mx-2 flex snap-x snap-mandatory scroll-px-2 gap-2 overflow-x-auto overscroll-x-contain scroll-smooth px-2 [scrollbar-width:none] motion-reduce:scroll-auto lg:mx-0 lg:gap-4 lg:scroll-px-0 lg:rounded-block lg:px-0">
        {shoots.map((shoot) => (
          <li key={shoot.id} className="w-[88%] shrink-0 snap-start *:h-full only:w-full md:w-[calc((100%-0.5rem)/2)] lg:w-[calc((100%-1rem)/2)] xl:w-[calc((100%-2rem)/3)]">
            <FolderCard shoot={shoot} users={users} now={now} href={`/shoots/${shoot.id}`} tone={statusOf(shoot, today) === "live" ? "lime" : "white"} />
          </li>
        ))}
      </ul>
      {shoots.length > 1 && (
        <div className="mt-2 hidden justify-end gap-2 lg:flex">
          <IconButton look="glass" icon="left" label="Previous shoots" onClick={() => move(-1)} />
          <IconButton look="glass" icon="right" label="More shoots" onClick={() => move(1)} />
        </div>
      )}
    </div>
  );
}
