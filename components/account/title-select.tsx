import { TITLES, WORK_ROLES } from "@/lib/schedule";
import { Icon } from "../ui/icon";
import type { Role, Space, Title, User, Work } from "@/lib/types";

export const ROLES = Object.keys(TITLES) as Role[];

/** The standard titles, then the ones an admin added. */
export const TitleOptions = ({ titles }: { titles: Title[] }) => (
  <>
    {ROLES.map((role) => <option key={role} value={role}>{TITLES[role]}</option>)}
    {titles.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
  </>
);

/** Pills to switch on and off, after one word that says what they are. On or off, they keep their width. */
function Pills<T extends string>({ word, label, options, on, onToggle }: { word: string; label: string; options: [T, string][]; on: T[]; onToggle: (value: T, on: boolean) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
      <span className="mb-0.5 w-full text-small font-medium">{word}</span>
      {options.map(([value, name]) => {
        const active = on.includes(value);
        return <button key={value} type="button" aria-pressed={active} onClick={() => onToggle(value, !active)} className="min-h-11 inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-line press px-4 text-small font-bold text-mute hover:text-ink aria-pressed:border-transparent aria-pressed:glass-clear aria-pressed:text-ink md:min-h-9"><Icon name={active ? "check" : "plus"} size={16} />{name}</button>;
      })}
    </div>
  );
}

/** What else someone does. */
export const AlsoPicker = ({ main, also, works, label, onChange }: { main?: string; also: string[]; works: Work[]; label: string; onChange: (also: string[]) => void }) => (
  <Pills word="Also works as" label={label} options={[...WORK_ROLES.map((role): [string, string] => [role, TITLES[role]]), ...works.map((work): [string, string] => [work.id, work.name])].filter(([job]) => job !== main)} on={also} onToggle={(role, on) => onChange(on ? [...also, role] : also.filter((r) => r !== role))} />
);

/** Which spaces someone belongs to. */
export const SpacePicker = ({ spaces, on, label, onToggle }: { spaces: Space[]; on: string[]; label: string; onToggle: (space: string, on: boolean) => void }) => (
  <Pills word="Spaces" label={label} options={spaces.map(({ id, name }) => [id, name])} on={on} onToggle={onToggle} />
);

export const titleValue = (user: User) => user.title?.id ?? user.role;

export function readTitle(value: string, titles: Title[]): { role: Role; title?: string } | undefined {
  const title = titles.find(({ id }) => id === value);
  if (title) return { role: title.role, title: title.id };
  const role = ROLES.find((r) => r === value);
  return role && { role };
}
