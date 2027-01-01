import Link from "next/link";
import { crewOf, jobsOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import type { Shoot, User } from "@/lib/types";
import { Icon } from "../ui/icon";
import { IconButton } from "../ui/icon-button";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { chip, list } from "../ui/styles";

/** Who is on this shoot, and what they do there. */
export function CrewSection({ shoot, users, edit }: { shoot: Shoot; users: User[]; edit?: string }) {
  const { allWorks } = useApp();
  return (
    <Section title="Crew" aside={edit && <Link href={edit} className={`${chip} gap-1.5`}><Icon name="people" size={16} /> Change crew</Link>}>
      <ul className={list}>
        {crewOf(shoot, users).map((user) => (
          <li key={user.id}>
            <Person user={user} detail={jobsOf(shoot, user.id, allWorks)} size={42}><IconButton icon="mail" label={`Email ${user.name}`} href={`mailto:${user.email}`} /></Person>
          </li>
        ))}
      </ul>
    </Section>
  );
}
