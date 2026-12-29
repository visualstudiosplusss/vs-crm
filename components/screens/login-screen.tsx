"use client";

import { TITLES } from "@/lib/schedule";
import { signIn } from "@/lib/session";
import { useStore } from "@/lib/store";
import { Icon } from "../ui/icon";
import { PageHeader } from "../ui/page-header";
import { Person } from "../ui/person";
import { Section } from "../ui/section";
import { list } from "../ui/styles";

export function LoginScreen() {
  const { users } = useStore();
  return (
    <main className="mx-auto max-w-lg px-1.5 pt-6 pb-6">
      <PageHeader title="VS+" sub="Shoots" />
      <Section title="Choose an account">
        <p className="mb-2 text-small text-mute">Demo sign-in, no password. Each title sees different actions.</p>
        <ul className={list}>
          {users.map((user) => (
            <li key={user.id}>
              <button onClick={() => signIn(user.id)} className="w-full"><Person user={user} detail={TITLES[user.role]} size={42}><Icon name="right" size={20} /></Person></button>
            </li>
          ))}
        </ul>
      </Section>
    </main>
  );
}
