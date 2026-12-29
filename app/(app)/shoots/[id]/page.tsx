import type { Metadata } from "next";
import { ShootScreen } from "@/components/screens/shoot-screen";

export const metadata: Metadata = { title: "Shoot" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <ShootScreen id={(await params).id} />;
}
