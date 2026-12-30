import Link from "next/link";
import { Icon, type IconName } from "./icon";

const looks = {
  /** Beside a title or in a row. */
  soft: "size-10 border-2 border-line bg-white hover:bg-ground",
  /** Among many others, where a filled button would shout. */
  bare: "size-10 text-mute hover:bg-ink/8 hover:text-ink",
  /** Floating over the page. */
  glass: "glass pointer-events-auto size-12",
};

type Props = {
  icon: IconName;
  /** Says what the button does, for screen readers and on hover. */
  label: string;
  look?: keyof typeof looks;
  /** Switched on, like a pin. */
  active?: boolean;
} & ({ href: string; onClick?: never } | { href?: never; onClick: () => void });

/** A round button with an icon and no words. */
export function IconButton({ icon, label, look = "soft", active, href, onClick }: Props) {
  const shared = {
    "aria-label": label,
    title: label,
    className: `grid shrink-0 place-items-center rounded-full transition duration-500 ease-spring active:scale-90 active:duration-100 lg:duration-150 ${looks[look]}`,
  };
  const content = <Icon name={icon} size={look === "glass" ? 23 : 20} active={active} />;
  if (href === undefined) return <button type="button" onClick={onClick} {...shared}>{content}</button>;
  if (href.startsWith("/")) return <Link href={href} {...shared}>{content}</Link>;
  return <a href={href} {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })} {...shared}>{content}</a>;
}
