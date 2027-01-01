import type { Metadata } from "next";
import { SpaceScreen } from "@/components/screens/space-screen";

export const metadata: Metadata = { title: "Space" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SpaceScreen key={id} id={id} />;
}
