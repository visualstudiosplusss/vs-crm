"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { newPassword } from "@/lib/new-password";
import { shootsAhead, titleOf } from "@/lib/schedule";
import { openTasks } from "@/lib/tasks";
import { save, setNotice, tap, useApp } from "@/lib/store";
import type { User } from "@/lib/types";
import { AddPersonForm } from "../account/add-person-form";
import { PersonDialog } from "../account/person-dialog";
import { TitlesSection } from "../account/titles-section";
import { WorksSection } from "../account/works-section";
import { AddButton } from "../ui/add-button";
import { Empty } from "../ui/empty";
import { Icon } from "../ui/icon";
import { PageHeader } from "../ui/page-header";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { list } from "../ui/styles";

export function PeopleScreen() {
  const { me, users, spaces, projects, shoots, errands, today } = useApp();
  const router = useRouter();
  const [picked, setPicked] = useState<string>();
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
    if (confirm(`${user.noAccount ? `Remove ${user.name} from the list?` : `Delete the account of ${user.name}? They are signed out at once and cannot come back in.`}${loses ? ` ${loses} will need someone else.` : ""} Finished work keeps their name. This cannot be undone.`)) { tap({ do: "removeUser", id: user.id }); setPicked(undefined); }
  };

  // In no space they see no projects, so that is said in the list.
  const about = (user: User) => {
    if (user.role === "admin") return titleOf(user);
    const inside = spaces.filter((space) => user.spaces?.includes(space.id)).map((space) => space.name);
    return <>{titleOf(user)}, {inside.length ? inside.join(" and ") : <span className="font-medium text-red-deep">no space yet</span>}</>;
  };
  const names = users.filter((user) => user.noAccount), accounts = users.filter((user) => !user.noAccount);
  const open = users.find((user) => user.id === picked);
  const close = () => setPicked(undefined);
  const rows = (some: User[]) => (
    <ul className={`${list} -my-1`}>
      {some.map((user) => (
        <li key={user.id}>
          <button type="button" onClick={() => setPicked(user.id)} className="flex w-full items-center gap-2 rounded-xl py-1 transition-colors hover:bg-ground">
            <Person user={user} size={44} detail={about(user)} /><span className="text-mute"><Icon name="next" size={16} /></span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      <PageHeader title="Accounts" count={accounts.length} action={<AddButton label="Add" title="Add someone">{() => <AddPersonForm />}</AddButton>} />
      <div className="grid grid-cols-1 items-start gap-4 *:min-w-0 lg:grid-cols-[3fr_2fr]">
        <div className="grid grid-cols-1 gap-4 *:min-w-0">
          {names.length > 0 && <Section title="Need an account" count={names.length}>{rows(names)}</Section>}
          <Section title="Everyone">{rows(accounts)}</Section>
        </div>
        <div className="grid grid-cols-1 gap-4 *:min-w-0">
          <TitlesSection />
          <WorksSection />
        </div>
      </div>
      {open && <PersonDialog key={open.id} user={open} onClose={close} onReset={() => reset(open)} onRemove={() => remove(open)} />}
    </>
  );
}
