import { canPickKit } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import type { Shoot, User } from "@/lib/types";
import { Empty } from "../ui/empty";
import { IconButton } from "../ui/icon-button";
import { Section } from "../ui/section";
import { list } from "../ui/styles";

export function KitSection({ shoot, me }: { shoot: Shoot; me: User }) {
  const { allKit } = useApp();
  const kit = allKit.filter((item) => shoot.kit.includes(item.id));
  const href = canPickKit(me, shoot) ? `/shoots/${shoot.id}/kit` : undefined;
  return (
    <Section title={`Kit (${kit.length})`} aside={href && kit.length > 0 && <IconButton icon="edit" label="Change kit" href={href} />}>
      {kit.length ? (
        <ul className={list}>
          {kit.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-2">
              <span className="font-medium">{item.name}</span>
              <span className="text-small text-mute">{item.category}</span>
            </li>
          ))}
        </ul>
      ) : (
        <Empty href={href} action="Pick kit">{href ? "Nothing picked yet." : "The camera person has not picked kit yet."}</Empty>
      )}
    </Section>
  );
}
