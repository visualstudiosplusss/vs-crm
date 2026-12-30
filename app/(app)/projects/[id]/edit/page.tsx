import type { Metadata } from "next";
import { EditProjectScreen } from "@/components/screens/project-form-screens";

export const metadata: Metadata = { title: "Edit project" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <EditProjectScreen id={(await params).id} />;
}
