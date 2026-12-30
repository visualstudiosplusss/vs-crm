import { useRef } from "react";
import { statusOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { IconButton } from "../ui/icon-button";
import { FolderCard } from "./folder-card";

/** Shoots as folder cards to swipe through, live ones in green. Desktop gets arrows below. */
export function ShootCarousel({ label, shoots }: { label: string; shoots: Shoot[] }) {
  const { everyone: users, now, today } = useApp();
  const track = useRef<HTMLUListElement>(null);
  const move = (cards: number) => {
    const list = track.current;
    if (list) list.scrollBy({ left: cards * list.firstElementChild!.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return (
    <div className="mt-3">
      {/* Runs to the screen edges on phones, so the next card shows it can be swiped. */}
      <ul ref={track} data-swipe aria-label={label} className="relative -mx-2 flex snap-x snap-mandatory scroll-px-2 gap-2 overflow-x-auto overscroll-x-contain px-2 [scrollbar-width:none] lg:mx-0 lg:gap-4 lg:scroll-px-0 lg:rounded-block lg:px-0">
        {shoots.map((shoot) => (
          <li key={shoot.id} className="w-[88%] shrink-0 snap-start *:h-full only:w-full md:w-[calc((100%-0.5rem)/2)] lg:w-full">
            <FolderCard shoot={shoot} users={users} now={now} href={`/shoots/${shoot.id}`} tone={statusOf(shoot, today) === "live" ? "green" : "white"} />
          </li>
        ))}
      </ul>
      {shoots.length > 1 && <p className="mt-3 hidden justify-end gap-1.5 lg:flex"><IconButton icon="left" label="Previous shoots" onClick={() => move(-1)} /><IconButton icon="right" label="More shoots" onClick={() => move(1)} /></p>}
    </div>
  );
}
