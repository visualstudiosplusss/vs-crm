"use client";

import { button } from "@/components/ui/styles";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="grid min-h-dvh place-content-center gap-4 p-6">
      <h1 className="text-heading">This page could not load</h1>
      <p>Your saved work is safe. Check your connection and try again.</p>
      <button onClick={retry} className={button()}>Try again</button>
    </main>
  );
}
