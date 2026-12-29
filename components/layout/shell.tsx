"use client";

import { usePathname } from "next/navigation";
import { signOut } from "@/lib/session";
import { useStore } from "@/lib/store";
import { button } from "../ui/styles";
import { BottomBar } from "./bottom-bar";
import { linksFor } from "./links";
import { Sidebar } from "./sidebar";

export function Shell({ children }: { children: React.ReactNode }) {
  const { me, ready } = useStore();
  const pathname = usePathname();

  if (!me) {
    if (!ready) return null;
    return (
      <main className="grid min-h-dvh place-content-center gap-4 p-6">
        <p>This account is not saved in this browser.</p>
        <form action={signOut}><button className={button()}>Choose another account</button></form>
      </main>
    );
  }

  const nav = { links: linksFor(me), pathname, me };
  return (
    <>
      <Sidebar {...nav} />
      <main className="mx-auto max-w-6xl px-2 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:mx-0 lg:px-4 lg:ml-56 lg:max-w-none lg:pb-4">
        {children}
      </main>
      <BottomBar {...nav} />
    </>
  );
}
