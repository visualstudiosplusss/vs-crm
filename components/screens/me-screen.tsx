"use client";

import { byDate, canManage, isOn, isOpen, titleOf } from "@/lib/schedule";
import { stopPush } from "@/lib/push";
import { signOut } from "@/lib/session";
import { useApp } from "@/lib/store";
import { NotificationsSection } from "../account/notifications";
import { ShootRows } from "../shoots/shoot-rows";
import { BlockLink } from "../ui/block-link";
import { Empty } from "../ui/empty";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { button, modules } from "../ui/styles";

export function MeScreen() {
  const { me, shoots, today } = useApp();
  const mine = shoots.filter((s) => isOn(s, me.id)).sort(byDate);
  const next = mine.filter((s) => isOpen(s, today));
  const past = mine.filter((s) => !next.includes(s)).reverse();

  return (
    <>
      <PageHeader title={me.name.split(" ")[0]} sub={titleOf(me)}><p className="mt-4 lg:mt-0">{me.name}, {me.email}</p></PageHeader>
      <div className={modules}>
        {me.role === "admin" && <BlockLink href="/people" tone="bg-amber-soft">Accounts and titles</BlockLink>}
        {me.role === "admin" && <BlockLink href="/kit">Kit</BlockLink>}
        {canManage(me) && <BlockLink href="/overview" tone="bg-green-soft">Project timeline</BlockLink>}
        {canManage(me) && <BlockLink href="/team">Team tasks</BlockLink>}
        {canManage(me) && <BlockLink href="/calendar?view=people">Who is free</BlockLink>}
        {!canManage(me) && (next.length > 0 || me.role !== "editor" || me.also) && <Section title="Your shoots">{next.length ? <ShootRows shoots={next} /> : <Empty>Nothing assigned yet.</Empty>}</Section>}
        {past.length > 0 && <Section title="Past shoots"><ShootRows shoots={past} /></Section>}
        <NotificationsSection />
        <Section title="Account">
          <form action={async () => { await stopPush().catch(() => {}); await signOut(); }}><button className={button()}>Sign out</button></form>
        </Section>
      </div>
    </>
  );
}
