import type { Metadata } from "next";
import { KitScreen } from "@/components/screens/kit-screen";

export const metadata: Metadata = { title: "Kit" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <KitScreen id={(await params).id} />;
}
