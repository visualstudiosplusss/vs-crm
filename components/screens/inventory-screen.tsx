"use client";

import { KIT_CATEGORIES } from "@/lib/kit";
import { canEditInventory, isOpen } from "@/lib/schedule";
import { tap, useApp } from "@/lib/store";
import type { KitItem } from "@/lib/types";
import { AddKitForm } from "../kit/add-kit-form";
import { AddButton } from "../ui/add-button";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { list, modules } from "../ui/styles";

export function InventoryScreen() {
  const { me, kit, shoots, today } = useApp();
  if (!canEditInventory(me)) {
    return <Section title="Kit"><Empty href="/" action="Home">Only admins and camera people can change the kit list.</Empty></Section>;
  }

  const remove = (item: KitItem) => {
    const booked = shoots.filter((s) => isOpen(s, today) && s.kit.includes(item.id)).map((s) => s.name);
    if (confirm(`Remove ${item.name} from the kit list?${booked.length ? ` It also comes off ${booked.join(", ")}.` : ""}`)) tap({ do: "removeKit", id: item.id });
  };

  return (
    <>
      <PageHeader title="Kit" count={kit.length} action={<AddButton label="Add" title="Add an item">{(close) => <AddKitForm onSaved={close} />}</AddButton>} />
      <div className={modules}>
        {KIT_CATEGORIES.filter((category) => kit.some((item) => item.category === category)).map((category) => (
          <Section key={category} title={category}>
            <ul className={list}>
              {kit.filter((item) => item.category === category).map((item) => (
                <li key={item.id} className="flex min-h-14 items-center justify-between gap-4 py-1">
                  <span className="min-w-0 font-medium break-words">{item.name}</span>
                  <IconButton look="bare" icon="trash" label={`Remove ${item.name}`} onClick={() => remove(item)} />
                </li>
              ))}
            </ul>
          </Section>
        ))}
      </div>
    </>
  );
}
