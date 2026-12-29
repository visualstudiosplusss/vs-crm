import Link from "next/link";
import { KIT } from "@/lib/kit";
import { canPickKit } from "@/lib/schedule";
import type { Shoot, User } from "@/lib/types";
import { Empty } from "../ui/empty";
import { Section } from "../ui/section";
import { list, textLink } from "../ui/styles";

export function KitSection({ shoot, me }: { shoot: Shoot; me: User }) {
  const kit = KIT.filter((item) => shoot.kit.includes(item.id));
  const href = canPickKit(me, shoot) ? `/shoots/${shoot.id}/kit` : undefined;
  return (
    <Section title={`Kit (${kit.length})`} aside={href && kit.length > 0 && <Link href={href} className={textLink}>Change kit</Link>}>
      {kit.length ? (
        <ul className={list}>
          {kit.map((item) => (
            <li key={item.id} className="flex justify-between gap-3 py-2.5">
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
