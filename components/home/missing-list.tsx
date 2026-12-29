import Link from "next/link";
import { canManage, canPickKit, canWriteProposal, formatDay, hasProposal } from "@/lib/schedule";
import type { Shoot, User } from "@/lib/types";
import { Section } from "../ui/section";
import { list } from "../ui/styles";

/** Managers see every gap. Crew see only the gaps they can fill. */
export function MissingList({ shoots, me }: { shoots: Shoot[]; me: User }) {
  const manages = canManage(me);
  const gaps = shoots.flatMap((shoot) => {
    const picks = canPickKit(me, shoot);
    return [
      ...(!hasProposal(shoot) && (manages || canWriteProposal(me, shoot)) ? [{ shoot, what: "No proposal yet", href: `/shoots/${shoot.id}` }] : []),
      ...(!shoot.kit.length && (manages || picks) ? [{ shoot, what: "No kit picked", href: `/shoots/${shoot.id}${picks ? "/kit" : ""}` }] : []),
    ];
  });
  if (!gaps.length) return null;

  return (
    <Section title={manages ? "Still missing" : "Waiting on you"}>
      <ul className={list}>
        {gaps.map(({ shoot, what, href }) => (
          <li key={shoot.id + what}>
            <Link href={href} className="group flex items-baseline justify-between gap-3 py-3">
              <span className="min-w-0">
                <span className="block font-medium underline-offset-4 group-hover:underline">{shoot.name}</span>
                <span className="text-small text-mute">{shoot.code}, {formatDay(shoot.date, { day: "numeric", month: "short" })}</span>
              </span>
              <span className="shrink-0 text-small text-alert">{what}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
