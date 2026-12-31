import { TITLES, WORK_ROLES } from "@/lib/schedule";
import { Icon } from "../ui/icon";
import type { Role, Title, User, WorkRole } from "@/lib/types";

export const ROLES = Object.keys(TITLES) as Role[];

/** The standard titles, then the ones an admin added. */
export const TitleOptions = ({ titles }: { titles: Title[] }) => (
  <>
    {ROLES.map((role) => <option key={role} value={role}>{TITLES[role]}</option>)}
    {titles.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
  </>
);

/** Ticks for what else someone does. */
export function AlsoPicker({ main, also, label, onChange }: { main?: Role; also: WorkRole[]; label: string; onChange: (also: WorkRole[]) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="mr-1 text-small text-mute">Also</span>
      {WORK_ROLES.filter((role) => role !== main).map((role) => {
        const on = also.includes(role);
        return <button key={role} type="button" aria-pressed={on} onClick={() => onChange(on ? also.filter((r) => r !== role) : [...also, role])} className="min-h-11 inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-line press px-4 text-small font-medium text-mute hover:text-ink aria-pressed:border-transparent aria-pressed:glass-clear aria-pressed:font-extrabold aria-pressed:text-ink md:min-h-9">{on && <Icon name="check" size={16} />}{TITLES[role]}</button>;
      })}
    </div>
  );
}

export const titleValue = (user: User) => user.title?.id ?? user.role;

export function readTitle(value: string, titles: Title[]): { role: Role; title?: string } | undefined {
  const title = titles.find(({ id }) => id === value);
  if (title) return { role: title.role, title: title.id };
  const role = ROLES.find((r) => r === value);
  return role && { role };
}
