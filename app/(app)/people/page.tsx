import type { Metadata } from "next";
import { PeopleScreen } from "@/components/screens/people-screen";

export const metadata: Metadata = { title: "Accounts" };

export default function Page() {
  return <PeopleScreen />;
}
