import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/screens/login-screen";
import { currentUserId } from "@/lib/server/user";

export const metadata: Metadata = { title: "Sign in" };

export default async function Page() {
  if (await currentUserId()) redirect("/");
  return <LoginScreen />;
}
