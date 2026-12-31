"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { newPassword } from "@/lib/new-password";
import { shootsAhead } from "@/lib/schedule";
import { openTasks } from "@/lib/tasks";
import { save, setNotice, tap, useApp } from "@/lib/store";
import type { User } from "@/lib/types";
import { AddPersonForm } from "../account/add-person-form";
import { AlsoPicker, readTitle, TitleOptions, titleValue } from "../account/title-select";
import { TitlesSection } from "../account/titles-section";
import { Dialog } from "../ui/dialog";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { chip, list } from "../ui/styles";

export function PeopleScreen() {
  const { me, users, titles, projects, shoots, errands, today } = useApp();
  const router = useRouter();
  const [making, setMaking] = useState<User>();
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

  const remove = (user: User) => {
    const ahead = shootsAhead(shoots, user.id, today).length, tasks = openTasks(projects, (task) => task.assignee === user.id).length;
    const todos = errands.filter((errand) => errand.who === user.id && !errand.done).length;
    const loses = [ahead && `${ahead} ${ahead === 1 ? "shoot" : "shoots"}`, tasks && `${tasks} open ${tasks === 1 ? "task" : "tasks"}`, todos && `${todos} ${todos === 1 ? "to-do" : "to-dos"}`].filter(Boolean).join(", ").replace(/, ([^,]*)$/, " and $1");
    if (confirm(`${user.noAccount ? `Remove ${user.name} from the list?` : `Delete the account of ${user.name}? They are signed out at once and cannot come back in.`}${loses ? ` ${loses} will need someone else.` : ""} Finished work keeps their name. This cannot be undone.`)) tap({ do: "removeUser", id: user.id });
  };

  return (
    <>
      <PageHeader title="Accounts" count={users.filter((user) => !user.noAccount).length} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2 xl:grid-cols-[1fr_2fr]">
        <div className="grid gap-4">
          <Section title="Add someone"><AddPersonForm /></Section>
          <TitlesSection />
        </div>
        <Section title="Everyone">
          <ul className={list}>
            {/* Those who still need an account come first. */}
            {users.toSorted((a, b) => Number(!!b.noAccount) - Number(!!a.noAccount)).map((user) => (
              <li key={user.id}>
                <Person user={user} detail={user.noAccount ? "No account yet, cannot sign in" : user.email}>
                  {user.id !== me.id && <IconButton icon="trash" label={user.noAccount ? `Remove ${user.name}` : `Delete the account of ${user.name}`} onClick={() => remove(user)} />}
                  {user.noAccount
                    ? <button type="button" onClick={() => setMaking(user)} className={chip}>Make account<span className="sr-only"> for {user.name}</span></button>
                    : <IconButton icon="key" label={`New password for ${user.name}`} onClick={() => reset(user)} />}
                </Person>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pb-3 sm:pl-13">
                  <select
                    aria-label={`Role of ${user.name}`}
                    value={titleValue(user)}
                    disabled={user.id === me.id}
                    onChange={(e) => tap({ do: "setRole", id: user.id, ...readTitle(e.target.value, titles)! })}
                    className="min-h-11 w-38 shrink-0 rounded-xl border border-line bg-white pl-2 text-small max-lg:text-body max-lg:tracking-tighter disabled:border-transparent disabled:opacity-60"
                  >
                    <TitleOptions titles={titles} />
                  </select>
                  <AlsoPicker main={user.role} also={user.also ?? []} label={`What else ${user.name} does`} onChange={(also) => tap({ do: "setAlso", id: user.id, also })} />
                </div>
              </li>
            ))}
          </ul>
        </Section>
      </div>
      {making && <Dialog title={`Account for ${making.name}`} onClose={() => setMaking(undefined)}><AddPersonForm user={making} /></Dialog>}
    </>
  );
}
