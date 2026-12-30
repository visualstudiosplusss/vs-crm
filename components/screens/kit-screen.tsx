"use client";

import Link from "next/link";
import { KIT_CATEGORIES } from "@/lib/kit";
import { canPickKit, formatDates, takenKit } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { KitOption } from "../shoots/kit-option";
import { WithShoot } from "../shoots/with-shoot";
import { Empty } from "../ui/empty";
import { FloatingAction } from "../ui/floating-action";
import { Icon } from "../ui/icon";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { button, list, modules } from "../ui/styles";
import { TopBar } from "../ui/top-bar";

export function KitScreen({ id }: { id: string }) {
  return <WithShoot id={id} editing>{(shoot) => <KitPicker shoot={shoot} />}</WithShoot>;
}

function KitPicker({ shoot }: { shoot: Shoot }) {
  const { me, shoots, kit } = useApp();
  const back = `/shoots/${shoot.id}`;
  if (!canPickKit(me, shoot)) {
    return <Section title="Kit"><Empty href={back} action="Back to the shoot">Only the camera person on this shoot can change its kit.</Empty></Section>;
  }

  const taken = takenKit(shoots, shoot.date, shoot.endDate, shoot.id);
  const toggle = (id: string) =>
    tap({ do: "setKit", id: shoot.id, item: id, on: !shoot.kit.includes(id) });

  return (
    <>
      <TopBar back={back} backLabel={shoot.name} />
      <PageHeader title="Kit" sub={`${shoot.kit.length} picked`}>
        <p className="mt-4 lg:mt-0">For {formatDates(shoot, { weekday: "long", day: "numeric", month: "long" })}. Changes save as you tap.</p>
      </PageHeader>
      <div className={`${modules} md:grid-cols-2`}>
        {KIT_CATEGORIES.filter((category) => kit.some((item) => item.category === category)).map((category) => (
          <Section key={category} title={category}>
            <div className={list}>
              {kit.filter((item) => item.category === category).map((item) => (
                <KitOption key={item.id} item={item} checked={shoot.kit.includes(item.id)} outWith={taken.get(item.id)} onToggle={() => toggle(item.id)} />
              ))}
            </div>
          </Section>
        ))}
      </div>
      <FloatingAction><Link href={back} className={`${button()} w-full`}><Icon name="check" size={20} /> Done</Link></FloatingAction>
    </>
  );
}
