"use client";

import { byDate, canManage, isOn, TITLES } from "@/lib/schedule";
import { signOut } from "@/lib/session";
import { resetDemo, useApp } from "@/lib/store";
import { ShootRows } from "../shoots/shoot-rows";
import { BlockLink } from "../ui/block-link";
import { Empty } from "../ui/empty";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { button } from "../ui/styles";

export function MeScreen() {
  const { me, shoots, today } = useApp();
  const mine = shoots.filter((s) => isOn(s, me.id)).sort(byDate);
  const next = mine.filter((s) => !s.endedAt && s.date >= today);
  const past = mine.filter((s) => !next.includes(s)).reverse();
  const reset = () => {
    if (confirm("Reset to the original demo data? Everything added in this browser is removed.")) resetDemo();
  };

  return (
    <>
      <PageHeader title={me.name.split(" ")[0]} sub={TITLES[me.role]}><p className="mt-4">{me.name}, {me.email}</p></PageHeader>
      <div className="grid items-start gap-1.5 lg:grid-cols-2">
        {me.role === "admin" && <BlockLink href="/people" tone="bg-lilac">Accounts and titles</BlockLink>}
        {canManage(me) && <BlockLink href="/calendar?view=people">Who is free</BlockLink>}
        {!canManage(me) && <Section title="Your shoots">{next.length ? <ShootRows shoots={next} /> : <Empty>Nothing assigned yet.</Empty>}</Section>}
        {past.length > 0 && <Section title="Past shoots"><ShootRows shoots={past} /></Section>}
        <Section title="Account">
          <div className="flex flex-wrap gap-2">
            <form action={signOut}><button className={button()}>Sign out</button></form>
            <button onClick={reset} className={button("line")}>Reset demo data</button>
          </div>
        </Section>
      </div>
    </>
  );
}
