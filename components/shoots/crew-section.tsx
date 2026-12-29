import { crewOf, TITLES } from "@/lib/schedule";
import type { Shoot, User } from "@/lib/types";
import { IconButton } from "../ui/icon-button";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { list } from "../ui/styles";

export function CrewSection({ shoot, users }: { shoot: Shoot; users: User[] }) {
  return (
    <Section title="Crew">
      <ul className={list}>
        {crewOf(shoot, users).map((user) => (
          <li key={user.id}>
            <Person user={user} detail={TITLES[user.role]} size={42}><IconButton icon="mail" label={`Email ${user.name}`} href={`mailto:${user.email}`} /></Person>
          </li>
        ))}
      </ul>
    </Section>
  );
}
