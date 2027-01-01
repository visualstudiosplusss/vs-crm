import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { LoginScreen } from "@/components/screens/login-screen";
import { currentUserId } from "@/lib/server/user";

export const metadata: Metadata = { title: "Sign in" };

// The phone's status bar joins the black at the top.
export const viewport: Viewport = { themeColor: "#1d1d1f", viewportFit: "cover" };

export default async function Page() {
  if (await currentUserId()) redirect("/");
  return <LoginScreen />;
}
