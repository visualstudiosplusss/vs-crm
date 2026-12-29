"use client";

import { saveUser, useApp } from "@/lib/store";
import type { Role } from "@/lib/types";
import { AddPersonForm } from "../account/add-person-form";
import { TitleOptions } from "../account/title-select";
import { Empty } from "../ui/empty";
import { PageHeader } from "../ui/page-header";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { list } from "../ui/styles";

export function PeopleScreen() {
  const { me, users } = useApp();
  if (me.role !== "admin") {
    return <Section title="Accounts"><Empty href="/" action="Home">Only admins can manage accounts.</Empty></Section>;
  }
  return (
    <>
      <PageHeader title="Accounts" sub={`${users.length} people`} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 xl:grid-cols-[1fr_2fr]">
        <Section title="Add someone"><AddPersonForm /></Section>
        <Section title="Everyone">
          <ul className={list}>
            {users.map((user) => (
              <li key={user.id}>
                <Person user={user} detail={user.email}>
                  <select
                    aria-label={`Title for ${user.name}`}
                    value={user.role}
                    disabled={user.id === me.id}
                    onChange={(e) => saveUser({ ...user, role: e.target.value as Role })}
                    className="min-h-11 w-38 shrink-0 rounded-xl border border-line bg-white pl-2 text-small max-lg:text-body max-lg:tracking-tighter disabled:border-transparent disabled:opacity-60"
                  >
                    <TitleOptions />
                  </select>
                </Person>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </>
  );
}
