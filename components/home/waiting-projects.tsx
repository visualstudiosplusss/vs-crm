import Link from "next/link";
import type { Project } from "@/lib/types";
import { Icon } from "../ui/icon";
import { tile } from "../ui/styles";

export type Waiting = { project: Project; what: string; href: string };

/** What only this person can do to take a project further. */
export function WaitingProjects({ waiting }: { waiting: Waiting[] }) {
  return (
    <ul className="grid grid-cols-1 gap-2.5">
        {waiting.map(({ project, what, href }) => (
          <li key={project.id}>
            <Link href={href} className={tile}>
              <span className="min-w-0 flex-1">
                <span className="block truncate leading-tight font-semibold">{project.name}</span>
                <span className="mt-0.5 block text-small leading-snug text-mute">{what}</span>
              </span>
              <span className="shrink-0 text-mute"><Icon name="next" size={14} /></span>
            </Link>
          </li>
        ))}
    </ul>
  );
}
