"use client";

import { useActionState, useState } from "react";
import { signIn } from "@/lib/session";
import { Labelled } from "../ui/labelled";
import { Logo, LogoMark } from "../ui/logo";
import { button, field } from "../ui/styles";

export function LoginScreen() {
  const [error, action, busy] = useActionState(signIn, "");
  // Kept here, because the form empties itself after each try.
  const [email, setEmail] = useState("");
  const [shown, setShown] = useState(false);
  return (
    // Black above and the form within reach of the thumb on phones, side by side on desktop.
    <main className="flex min-h-dvh flex-col bg-ink md:grid md:grid-cols-2">
      <div className="relative flex min-h-56 flex-1 flex-col justify-between overflow-hidden px-6 pt-[calc(1.75rem+env(safe-area-inset-top))] pb-8 text-white md:p-12">
        <LogoMark className="absolute -right-[18%] bottom-[8%] w-[105%] max-w-3xl text-white/10" />
        <h1><Logo className="text-[2rem] md:text-[2.5rem]" /></h1>
        <p className="relative max-w-lg text-display text-balance">Everyone on the same page.</p>
      </div>
      <div className="rounded-t-[2rem] bg-white px-6 pt-8 pb-[calc(1.5rem+env(safe-area-inset-bottom))] md:grid md:place-items-center md:rounded-none md:p-12">
        <form action={action} className="grid w-full gap-5 md:max-w-sm">
          <h2 className="text-title">Sign in</h2>
          <Labelled label="Email"><input name="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={`${field} min-h-14!`} /></Labelled>
          <div className="relative">
            <Labelled label="Password"><input name="password" type={shown ? "text" : "password"} required autoComplete="current-password" autoCapitalize="none" spellCheck={false} className={`${field} min-h-14! pr-20!`} /></Labelled>
            <button type="button" aria-label={shown ? "Hide password" : "Show password"} onClick={() => setShown(!shown)} className="absolute right-1.5 bottom-1.5 min-h-11 w-16 rounded-xl text-small font-bold text-mute hover:text-ink">{shown ? "Hide" : "Show"}</button>
          </div>
          <p role="alert" className="text-small text-red empty:hidden">{!busy && error}</p>
          <button disabled={busy} className={`${button()} min-h-14! w-full`}>{busy ? "Signing in" : "Sign in"}</button>
          <p className="text-center text-small text-mute">No account, or forgot your password? Ask your admin.</p>
        </form>
      </div>
    </main>
  );
}
