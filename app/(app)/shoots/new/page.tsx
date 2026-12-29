import type { Metadata } from "next";
import { NewShootScreen } from "@/components/screens/shoot-form-screens";

export const metadata: Metadata = { title: "New shoot" };

export default function Page() {
  return <NewShootScreen />;
}
