"use client";

import { Fragment } from "react";
import { useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { Empty } from "../ui/empty";
import { Section } from "../ui/section";

/** Finds a shoot by id, or says it is missing once this browser's data has loaded. */
export function WithShoot({ id, children }: { id: string; children: (shoot: Shoot) => React.ReactNode }) {
  const { shoots, ready } = useApp();
  const shoot = shoots.find((s) => s.id === id);
  // Starts forms afresh once saved data is in, so they never hold the server's older values.
  if (shoot) return <Fragment key={String(ready)}>{children(shoot)}</Fragment>;
  if (!ready) return null;
  return <Section title="Shoot not found"><Empty href="/shoots" action="All shoots">This shoot does not exist, or was made in another browser.</Empty></Section>;
}
