"use client";

import { useRouter } from "next/navigation";
import { newPassword } from "@/lib/new-password";
import { save, setNotice, tap, useApp } from "@/lib/store";
import type { User } from "@/lib/types";
import { AddPersonForm } from "../account/add-person-form";
import { readTitle, TitleOptions, titleValue } from "../account/title-select";
import { TitlesSection } from "../account/titles-section";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { list } from "../ui/styles";

export function PeopleScreen() {
  const { me, users, titles } = useApp();
  const router = useRouter();
  if (me.role !== "admin") {
    return <Section title="Accounts"><Empty href="/" action="Home">Only admins can manage accounts.</Empty></Section>;
  }
  const reset = async (user: User) => {
    if (!confirm(`Give ${user.name} a new password? The old one stops working and they are signed out everywhere.`)) return;
    const password = newPassword();
    const { error } = await save({ do: "setPassword", id: user.id, password });
    if (error) return setNotice(error);
    prompt(`New password for ${user.name}. Copy it now, it is not shown again.`, password);
    // Their own sign-in ended too.
    if (user.id === me.id) router.replace("/login");
  };

  return (
    <>
      <PageHeader title="Accounts" sub={`${users.length} people`} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 xl:grid-cols-[1fr_2fr]">
        <div className="grid gap-4">
          <Section title="Add someone"><AddPersonForm /></Section>
          <TitlesSection />
        </div>
        <Section title="Everyone">
          <ul className={list}>
            {users.map((user) => (
              <li key={user.id}>
                <Person user={user} detail={user.email}>
                  <select
                    aria-label={`Title for ${user.name}`}
                    value={titleValue(user)}
                    disabled={user.id === me.id}
                    onChange={(e) => tap({ do: "setRole", id: user.id, ...readTitle(e.target.value, titles)! })}
                    className="min-h-11 w-38 shrink-0 rounded-xl border border-line bg-white pl-2 text-small max-lg:text-body max-lg:tracking-tighter disabled:border-transparent disabled:opacity-60"
                  >
                    <TitleOptions titles={titles} />
                  </select>
                  <IconButton icon="key" label={`New password for ${user.name}`} onClick={() => reset(user)} />
                </Person>
              </li>
            ))}
          </ul>
        </Section>
      </div>
    </>
  );
}
