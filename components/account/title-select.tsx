import { TITLES } from "@/lib/schedule";
import type { Role, Title, User } from "@/lib/types";

export const ROLES = Object.keys(TITLES) as Role[];

/** The standard titles, then the ones an admin added. */
export const TitleOptions = ({ titles }: { titles: Title[] }) => (
  <>
    {ROLES.map((role) => <option key={role} value={role}>{TITLES[role]}</option>)}
    {titles.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
  </>
);

export const titleValue = (user: User) => user.title?.id ?? user.role;

export function readTitle(value: string, titles: Title[]): { role: Role; title?: string } | undefined {
  const title = titles.find(({ id }) => id === value);
  if (title) return { role: title.role, title: title.id };
  const role = ROLES.find((r) => r === value);
  return role && { role };
}
