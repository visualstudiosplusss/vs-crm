"use client";

import { useActionState, useState } from "react";
import { signIn } from "@/lib/session";
import { Labelled } from "../ui/labelled";
import { Logo } from "../ui/logo";
import { PageHeader } from "../ui/page-header";
import { Section } from "../ui/section";
import { button, field } from "../ui/styles";

export function LoginScreen() {
  const [error, action, busy] = useActionState(signIn, "");
  // Kept here, because the form empties itself after each try.
  const [email, setEmail] = useState("");
  return (
    <main className="mx-auto max-w-lg px-2 pt-6 pb-6">
      <PageHeader title={<span className="flex items-center gap-3"><Logo size={40} /> Harmon</span>} sub="Plan projects and shoots together" />
      <Section title="Sign in">
        <form action={action} className="space-y-4">
          <Labelled label="Email"><input name="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} /></Labelled>
          <Labelled label="Password"><input name="password" type="password" required autoComplete="current-password" className={field} /></Labelled>
          <button disabled={busy} className={`${button()} w-full`}>{busy ? "Signing in" : "Sign in"}</button>
          <p role="alert" className="text-small text-red empty:hidden">{!busy && error}</p>
          <p className="text-small text-mute">No account, or forgot your password? Ask your admin.</p>
        </form>
      </Section>
    </main>
  );
}
