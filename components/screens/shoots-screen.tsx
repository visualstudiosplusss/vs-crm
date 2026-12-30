"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { byDate, can, formatDay, isOn, searchShoots, statusOf } from "@/lib/schedule";
import { useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { ShootRows } from "../shoots/shoot-rows";
import { Empty } from "../ui/empty";
import { Icon } from "../ui/icon";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { Segmented } from "../ui/segmented";
import { pinned, search, modules } from "../ui/styles";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "mine", label: "Mine" },
  { value: "live", label: "Live" },
  { value: "upcoming", label: "Upcoming" },
  { value: "past", label: "Past" },
  { value: "archived", label: "Archived" },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

export function ShootsScreen() {
  const { me, users, shoots, archive, today } = useApp();
  const params = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const [filter, setFilter] = useState<Filter>(FILTERS.find((f) => f.value === params.get("status"))?.value ?? "all");
  const filters = FILTERS.filter((f) =>
    f.value === "mine" ? shoots.some((s) => isOn(s, me.id)) : f.value !== "archived" || can(me, "shoots"));

  // Written on blur, not per key: Safari limits how often the URL may change.
  const sync = (q: string, status: Filter) =>
    window.history.replaceState(null, "", `/shoots?${new URLSearchParams({ q, status })}`);

  const matches = (shoot: Shoot) => {
    const status = statusOf(shoot, today);
    if (filter === "all") return true;
    if (filter === "mine") return isOn(shoot, me.id);
    if (filter === "past") return status === "done" || status === "unlogged";
    if (filter === "upcoming") return status === "upcoming" || status === "between";
    return status === filter;
  };
  const found = searchShoots({ shoots: filter === "archived" && can(me, "shoots") ? archive : shoots, users }, query).filter(matches).sort((a, b) => byDate(b, a));
  const months = [...new Set(found.map((s) => s.date.slice(0, 7)))];

  return (
    <>
      <PageHeader title="Shoots" count={found.length} />
      <div className={pinned}>
        <label className="relative block w-full max-w-xl">
          <span className="sr-only">Search shoots</span>
          <span className="absolute inset-y-0 left-4 z-1 grid place-items-center text-mute"><Icon name="search" size={20} /></span>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} onBlur={() => sync(query, filter)} placeholder="Code, client, place or person" className={search} />
        </label>
        <div className="w-full max-w-xl"><Segmented label="Filter" options={filters} value={filter} onChange={(next) => { setFilter(next); sync(query, next); }} /></div>
      </div>
      <div className={modules}>
        {months.map((month) => (
          <Section key={month} title={formatDay(`${month}-01`, { month: "long", year: "numeric" })}>
            <ShootRows shoots={found.filter((s) => s.date.startsWith(month))} />
          </Section>
        ))}
      </div>
      {!found.length && <Section title="Nothing found"><Empty>{filter === "archived" && !query ? "Archived shoots are kept here." : "Try a shorter search or another filter."}</Empty></Section>}
    </>
  );
}
