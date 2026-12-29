import type { Metadata } from "next";
import { RescheduleScreen } from "@/components/screens/reschedule-screen";

export const metadata: Metadata = { title: "Reschedule" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RescheduleScreen id={(await params).id} />;
}
