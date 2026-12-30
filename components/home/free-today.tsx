import { busyPeople, CREW_ROLES, TITLES } from "@/lib/schedule";
import type { Data, Day } from "@/lib/types";
import { IconButton } from "../ui/icon-button";
import { Person } from "../ui/person";

export function FreeToday({ users, shoots, today }: Pick<Data, "users" | "shoots"> & { today: Day }) {
  const busy = busyPeople(shoots, today);
  const crew = users.filter((user) => CREW_ROLES.some((role) => role === user.role));
  const free = crew.filter((user) => !busy.has(user.id));
  return (
    <section className="rounded-block bg-lilac p-4 sm:p-6">
      <div className="flex items-center justify-between gap-4 lg:min-h-14 lg:border-b lg:border-ink lg:pb-4">
        <h2 className="text-heading">Free today</h2>
        <IconButton icon="calendar" label="Who is free on other days" href="/calendar?view=people" />
      </div>
      <p className="mt-4 mb-4 text-display">{free.length}<span className="opacity-45">/{crew.length}</span></p>
      <ul>
        {free.map((user) => (
          <li key={user.id} className="-my-1"><Person user={user}><span className="text-small">{TITLES[user.role]}</span></Person></li>
        ))}
      </ul>
    </section>
  );
}
