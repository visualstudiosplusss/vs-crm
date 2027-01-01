"use client";

import { byDate, can, isCrew, isOn, isOpen, titleOf } from "@/lib/schedule";
import { stopPush } from "@/lib/push";
import { signOut } from "@/lib/session";
import { useApp } from "@/lib/store";
import { NotificationsSection } from "../account/notifications";
import { ShootRows } from "../shoots/shoot-rows";
import { Empty } from "../ui/empty";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { button, modules } from "../ui/styles";

export function MeScreen() {
  const { me, shoots, films, today } = useApp();
  const mine = shoots.filter((s) => isOn(s, me.id)).sort(byDate);
  const next = mine.filter((s) => isOpen(s, today));
  const past = mine.filter((s) => !next.includes(s)).reverse();

  return (
    <>
      <PageHeader title={me.name.split(" ")[0]} sub={<span className="break-words">{titleOf(me)}, {me.email}</span>} />
      <div className={modules}>
        {!can(me, "see") && (next.length > 0 || (films && (me.role !== "editor" || isCrew(me)))) && <Section title="Your shoots">{next.length ? <ShootRows shoots={next} /> : <Empty>Nothing assigned yet.</Empty>}</Section>}
        {past.length > 0 && <Section title="Past shoots"><ShootRows shoots={past} /></Section>}
        <NotificationsSection />
        <Section title="Account">
          <form action={async () => { await stopPush().catch(() => {}); await signOut(); }}><button className={button()}>Sign out</button></form>
        </Section>
      </div>
    </>
  );
}
