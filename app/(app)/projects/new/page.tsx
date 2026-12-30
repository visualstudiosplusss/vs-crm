import type { Metadata } from "next";
import { NewProjectScreen } from "@/components/screens/project-form-screens";

export const metadata: Metadata = { title: "New project" };

export default function Page() {
  return <NewProjectScreen />;
}
