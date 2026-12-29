import { crewOf, TITLES } from "@/lib/schedule";
import type { Shoot, User } from "@/lib/types";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { list, textLink } from "../ui/styles";

export function CrewSection({ shoot, users }: { shoot: Shoot; users: User[] }) {
  return (
    <Section title="Crew">
      <ul className={list}>
        {crewOf(shoot, users).map((user) => (
          <li key={user.id}>
            <Person user={user} detail={TITLES[user.role]} size={42}><a href={`mailto:${user.email}`} className={textLink}>Email</a></Person>
          </li>
        ))}
      </ul>
    </Section>
  );
}
