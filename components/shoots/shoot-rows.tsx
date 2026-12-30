"use client";

import { useApp } from "@/lib/store";
import type { Shoot } from "@/lib/types";
import { list } from "../ui/styles";
import { ShootRow } from "./shoot-row";

export function ShootRows({ shoots }: { shoots: Shoot[] }) {
  const { everyone: users, today } = useApp();
  return (
    <ul className={list}>
      {shoots.map((shoot) => <ShootRow key={shoot.id} shoot={shoot} users={users} today={today} />)}
    </ul>
  );
}
