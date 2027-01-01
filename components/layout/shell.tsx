"use client";

import { usePathname } from "next/navigation";
import { setNotice, useApp, useNotice } from "@/lib/store";
import { IconButton } from "../ui/icon-button";
import { BottomBar } from "./bottom-bar";
import { linksFor } from "./links";
import { Sidebar } from "./sidebar";

export function Shell({ children }: { children: React.ReactNode }) {
  const { me, films } = useApp();
  const nav = { links: linksFor(me, films), pathname: usePathname(), me };
  return (
    <>
      <Sidebar {...nav} />
      <main className="mx-auto max-w-6xl px-2 pt-2 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:mr-0 md:ml-60 md:max-w-none md:px-5 md:pb-6">
        {children}
      </main>
      <BottomBar {...nav} />
      <Notice />
    </>
  );
}

/** Says why the last tap was not saved. */
function Notice() {
  const text = useNotice();
  return (
    <div role="alert" className="fixed inset-x-2 top-2 z-50 mx-auto max-w-lg">
      {text && (
        <div key={text} className="shake flex items-center justify-between gap-4 rounded-block bg-white p-4 text-red shadow-lg">
          {text} <IconButton icon="close" label="Close message" onClick={() => setNotice("")} />
        </div>
      )}
    </div>
  );
}
