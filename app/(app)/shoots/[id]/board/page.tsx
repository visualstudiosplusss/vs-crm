import type { Metadata } from "next";
import { ProjectScreen } from "@/components/screens/project-screen";

export const metadata: Metadata = { title: "Project board" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ProjectScreen id={(await params).id} />;
}
