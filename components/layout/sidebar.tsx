import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { can, titleOf } from "@/lib/schedule";
import { approvesLeave } from "@/lib/leave";
import { useApp } from "@/lib/store";
import { canComment, isDone, isLate } from "@/lib/tasks";
import type { Project, Space, User } from "@/lib/types";
import { SpaceDialog } from "../project/space-dialog";
import { FillIcon } from "../project/task-labels";
import { Avatar } from "../ui/avatar";
import { Logo } from "../ui/logo";
import { Icon } from "../ui/icon";
import { Count } from "../ui/section";
import { isCurrent, type NavLink } from "./links";

const ROW = "flex min-h-10 items-center gap-2.5 rounded-lg px-2.5 text-small font-medium text-coal transition-colors hover:bg-ground hover:text-ink aria-[current]:bg-blue-soft aria-[current]:font-extrabold aria-[current]:text-ink";

/** A space keeps its colour, whatever it is called and whichever others there are. */
const TONES = ["bg-violet", "bg-blue", "bg-peach", "bg-green", "bg-pink", "bg-amber"];
const SMALL = "grid size-7 max-md:size-11 place-items-center rounded-full glass-clear press";

type Nav = { links: NavLink[]; pathname: string; me: User };

/** Flat beside the work on desktop. Phones open the same menu from the bar. */
export const Sidebar = (nav: Nav) => (
  <nav aria-label="Main" className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r-[1.5px] border-line bg-white md:flex"><Menu {...nav} /></nav>
);

/** Everything that is not in the bar, on a sheet that slides up behind it. The bar stays, and its last button closes this again. */
export function MenuSheet({ onClose, ...nav }: Nav & { onClose: () => void }) {
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => { sheet.current?.focus(); }, []);
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-15 flex flex-col justify-end md:hidden">
      <button type="button" tabIndex={-1} aria-label="Close menu" onClick={onClose} className="absolute inset-0 bg-ink/25 backdrop-blur-md" />
      <div ref={sheet} tabIndex={-1} role="dialog" aria-label="Menu" onClick={(e) => { if ((e.target as HTMLElement).closest("a")) onClose(); }}
        className="sheet-up relative flex max-h-[85dvh] flex-col rounded-t-block bg-white pt-3 pb-[calc(5.25rem+env(safe-area-inset-bottom))] outline-none [&_a]:min-h-11 [&_input]:min-h-12 [&_input]:text-body [&_summary]:min-h-11">
        <Menu {...nav} phone />
      </div>
    </div>
  );
}

/** Search, the daily pages, those for running the studio, then the projects in their spaces. */
function Menu({ links, pathname, me, phone }: Nav & { phone?: boolean }) {
  const { projects, spaces, shoots, errands, leaves, today } = useApp();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<{ space?: Space }>();
  const search = useRef<HTMLInputElement>(null);
  const manages = can(me, "see");
  const create = links.find((link) => link.icon === "create");
  const pages = links.filter((link) => link !== create && link.icon !== "person");

  useEffect(() => {
    const slash = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest("input, textarea, select, dialog, [contenteditable]")) return;
      e.preventDefault();
      search.current?.focus();
    };
    document.addEventListener("keydown", slash);
    return () => document.removeEventListener("keydown", slash);
  }, []);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const found = projects.filter((project) => words.every((word) => `${project.name} ${project.client}`.toLowerCase().includes(word)));
  const pinned = projects.filter((project) => me.pins?.includes(project.id));
  // Everyone else sees only what they work on. The rest is under Projects.
  const rest = projects.filter((project) => project.step !== "published" && !pinned.includes(project) && (manages || canComment(me, project, shoots)));

  const lateTasks = manages ? projects.flatMap((project) => project.tasks.filter((task) => isLate(project, task, today))).length : 0;

  const todos = errands.filter((errand) => errand.who === me.id && !errand.done);
  const asked = approvesLeave(me) ? leaves.filter((leave) => leave.status === "pending").length : 0;
  const count = (href: string) => href === "/leave" && asked > 0 ? <Count>{asked}<span className="sr-only"> to approve</span></Count> : href === "/team" && lateTasks > 0 ? <Count bad>{lateTasks}</Count>
    : href === "/todos" && todos.length > 0 && <Count bad={todos.some((errand) => errand.due && errand.due < today)}>{todos.length}</Count>;

  const page = ({ href, label, icon }: NavLink) => {
    const active = isCurrent(href, pathname);
    return <Link key={href} href={href} aria-current={active ? "page" : undefined} className={ROW}><Icon name={icon} size={19} active={active} /><span>{label}</span>{count(href)}</Link>;
  };
  const own = (
    <Link href="/me" aria-current={pathname === "/me" ? "page" : undefined} className={`${phone ? "mx-3 mb-2" : "m-3"} flex shrink-0 items-center gap-2.5 rounded-lg p-2.5 transition-colors hover:bg-ground aria-[current]:bg-blue-soft`}>
      <Avatar user={me} size={phone ? 44 : 32} /><span className="min-w-0 flex-1"><span className={`block truncate font-medium ${phone ? "text-lead" : "text-small"}`}>{me.name}</span><span className="block truncate text-tiny text-mute">{titleOf(me)}</span></span><Icon name="next" size={14} />
    </Link>
  );
  // The bar has the daily pages already, so the sheet only shows the others, as large tiles.
  const tiles = pages.filter((link) => !link.phone);
  return (
    <>
      {phone ? own : <Link href="/" className="flex shrink-0 items-center gap-2.5 px-5 pt-5 pb-3">
        <Logo className="text-[1.5rem]" />
      </Link>}
      <label className="relative mx-3 mb-1 block shrink-0">
        <span className="sr-only">Find a project</span>
        <span className="absolute inset-y-0 left-3.5 z-1 grid place-items-center text-mute"><Icon name="search" size={16} /></span>
        <input ref={search} type="search" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { setQuery(""); e.currentTarget.blur(); } }} placeholder="Find a project" className="peer min-h-10 w-full rounded-lg bg-ground pr-10 pl-10 text-small outline-none placeholder:text-mute focus:ring-2 focus:ring-ink" />
        <kbd aria-hidden className="max-md:hidden! pointer-events-none absolute top-1/2 right-2 hidden size-6 -translate-y-1/2 place-items-center rounded-lg bg-white font-sans text-tiny text-mute peer-placeholder-shown:grid peer-focus:hidden">/</kbd>
      </label>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pt-2 pb-4 [scrollbar-width:thin]">
        {words.length ? (
          <Group title="Found" count={found.length}><Projects projects={found} pathname={pathname} me={me} most={12} onOpen={() => setQuery("")} /></Group>
        ) : (
          <>
            {phone && tiles.length > 0 && (
              <div className="mb-5 grid grid-cols-3 gap-2">
                {tiles.map(({ href, label, icon }) => (
                  <Link key={href} href={href} aria-current={isCurrent(href, pathname) ? "page" : undefined} className="flex min-h-22 flex-col justify-between rounded-xl border-[1.5px] border-line p-3 text-small font-extrabold aria-[current]:border-ink">
                    <Icon name={icon} size={24} active={isCurrent(href, pathname)} /><span>{label} {count(href)}</span>
                  </Link>
                ))}
              </div>
            )}
            {!phone && <div className="grid gap-0.5">{pages.filter((link) => !link.manage).map(page)}</div>}
            {!phone && pages.some((link) => link.manage) && <Group title="Manage"><div className="grid gap-0.5">{pages.filter((link) => link.manage).map(page)}</div></Group>}
            {pinned.length > 0 && <Group title="Pinned" count={pinned.length}><Projects projects={pinned} pathname={pathname} me={me} most={50} /></Group>}
            <Group title="Spaces"
              aside={create && <button type="button" aria-label="New space" title="New space" onClick={() => setEditing({})} className={SMALL}><Icon name="plus" size={16} /></button>}>
              {spaces.map((space) => {
                const { id, name } = space;
                const inside = rest.filter((project) => project.space === id);
                // Someone with work in another space only looks around there.
                const own = create && can(me, "projects", id);
                if (!inside.length && !me.spaces?.includes(id) && !own) return null;
                return (
                  <div key={id} className="relative">
                    <details open className="group/space">
                      {/* The name opens the space, the rest of the line folds it. */}
                      <summary className={`${ROW} ${own ? "pr-17 max-md:pr-26" : ""} gap-1.5! cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                        <span className="-mx-1 text-mute transition-transform group-open/space:rotate-90"><Icon name="next" size={12} /></span>
                        <span aria-hidden className={`grid size-6 shrink-0 place-items-center rounded-lg text-tiny font-extrabold text-ink ${TONES[parseInt(id.slice(0, 8), 16) % TONES.length]}`}>{name.charAt(0).toUpperCase()}</span>
                        <Link href={`/spaces/${id}`} title={name} aria-current={pathname === `/spaces/${id}` ? "page" : undefined} className="flex min-h-10 min-w-0 items-center gap-1 text-ink hover:underline aria-[current]:text-blue-deep"><span className="truncate">{name}</span><Count>{inside.length}</Count></Link>
                      </summary>
                      <div className="pl-3">{!inside.length && own ? <Link href={`/projects/new?space=${id}`} className={ROW}><span className="grid w-5 place-items-center"><Icon name="plus" size={16} /></span> New project</Link> : <Projects projects={inside} pathname={pathname} me={me} most={6} />}</div>
                    </details>
                    {own && (
                      <div className="absolute top-1.5 right-1.5 flex gap-1 max-md:top-0 max-md:right-0">
                        <button type="button" aria-label={`Edit space ${name}`} title={me.role === "admin" ? "People, name or remove" : "Rename or remove"} onClick={() => setEditing({ space })} className="grid size-7 place-items-center rounded-full text-mute press hover:text-ink max-md:size-11"><Icon name="more" size={16} /></button>
                        <Link href={`/projects/new?space=${id}`} aria-label={`New project in ${name}`} title={`New project in ${name}`} className={SMALL}><Icon name="plus" size={16} /></Link>
                      </div>
                    )}
                  </div>
                );
              })}
              {!manages && !rest.length && <p className="px-3 py-2 text-small text-mute">Nothing here</p>}
            </Group>
          </>
        )}
      </div>
      {!phone && own}
      {editing && <SpaceDialog space={editing.space} onClose={() => setEditing(undefined)} />}
    </>
  );
}

/** A part of the menu that folds away under its name. */
function Group({ title, count, aside, children }: { title: string; count?: number; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="relative mt-5 first:mt-0">
      <details open className="group">
        <summary className="mb-1 flex min-h-7 cursor-pointer list-none items-center gap-1.5 rounded-lg px-2.5 text-tiny font-semibold text-mute hover:text-ink [&::-webkit-details-marker]:hidden">
          {title}{count !== undefined && <Count>{count}</Count>}<span className="transition-transform group-open:rotate-90"><Icon name="next" size={12} /></span>
        </summary>
        {children}
      </details>
      {aside && <div className="absolute top-0 right-1.5 max-md:right-0">{aside}</div>}
    </div>
  );
}

/** Late ones first, and at most `most`, so the menu stays short however many projects there are. */
function Projects({ projects, pathname, me, most, onOpen }: { projects: Project[]; pathname: string; me: User; most: number; onOpen?: () => void }) {
  const { today } = useApp();
  const here = (project: Project) => pathname.startsWith(`/projects/${project.id}`);
  const late = (project: Project) => project.tasks.filter((task) => (can(me, "see") || task.assignee === me.id) && isLate(project, task, today)).length;
  const shown = projects.toSorted((a, b) => late(b) - late(a)).filter((project, i) => i < most || here(project));
  if (!projects.length) return <p className="px-3 py-2 text-small text-mute">Nothing here</p>;
  return (
    <ul className="grid grid-cols-1 gap-0.5">
      {shown.map((project) => {
        const steps = [...project.steps, "published"], behind = late(project);
        const mine = project.tasks.filter((task) => task.assignee === me.id && !isDone(project, task)).length;
        return (
          <li key={project.id}>
            <Link href={`/projects/${project.id}`} onClick={onOpen} aria-current={here(project) ? "true" : undefined} className={ROW}>
              <span className="grid w-5 place-items-center"><FillIcon share={steps.indexOf(project.step) / (steps.length - 1)} size={18} waits={project.step === "approval"} /></span><span className="flex min-w-0 flex-1 gap-1.5"><span className="truncate">{project.name}</span>
                {behind > 0 ? <span title={`${behind} late`}><Count bad>{behind}<span className="sr-only"> late</span></Count></span> : mine > 0 && <span title="Your open tasks"><Count>{mine}<span className="sr-only"> open tasks</span></Count></span>}
              </span>
            </Link>
          </li>
        );
      })}
      {projects.length > shown.length && <li><Link href="/projects" className={ROW}><span className="pl-7.5">{projects.length - shown.length} more</span></Link></li>}
    </ul>
  );
}
