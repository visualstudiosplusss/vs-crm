import Link from "next/link";
import { crewOf, jobsOf } from "@/lib/schedule";
import type { Shoot, User } from "@/lib/types";
import { IconButton } from "../ui/icon-button";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { chip, list } from "../ui/styles";

export function CrewSection({ shoot, users, edit }: { shoot: Shoot; users: User[]; edit?: string }) {
  return (
    <Section title="Crew" aside={edit && <Link href={edit} className={chip}>Change</Link>}>
      <ul className={list}>
        {crewOf(shoot, users).map((user) => (
          <li key={user.id}>
            <Person user={user} detail={jobsOf(shoot, user.id)} size={42}><IconButton icon="mail" label={`Email ${user.name}`} href={`mailto:${user.email}`} /></Person>
          </li>
        ))}
      </ul>
    </Section>
  );
}
