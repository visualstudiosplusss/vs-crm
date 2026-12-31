import type { Metadata } from "next";
import { NewProjectScreen } from "@/components/screens/project-form-screens";

export const metadata: Metadata = { title: "New project" };

export default async function Page({ searchParams }: { searchParams: Promise<{ space?: string | string[] }> }) {
  return <NewProjectScreen space={String((await searchParams).space ?? "")} />;
}
