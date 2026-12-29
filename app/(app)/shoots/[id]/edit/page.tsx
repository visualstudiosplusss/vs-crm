import type { Metadata } from "next";
import { EditShootScreen } from "@/components/screens/shoot-form-screens";

export const metadata: Metadata = { title: "Edit shoot" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <EditShootScreen id={(await params).id} />;
}
