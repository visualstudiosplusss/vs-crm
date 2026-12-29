import type { Metadata } from "next";
import { ShootsScreen } from "@/components/screens/shoots-screen";

export const metadata: Metadata = { title: "Shoots" };

export default function Page() {
  return <ShootsScreen />;
}
