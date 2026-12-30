import type { Metadata } from "next";
import { TeamScreen } from "@/components/screens/team-screen";

export const metadata: Metadata = { title: "Team tasks" };

export default function Page() {
  return <TeamScreen />;
}
