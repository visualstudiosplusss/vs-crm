import type { Metadata } from "next";
import { LeaveScreen } from "@/components/screens/leave-screen";

export const metadata: Metadata = { title: "Leave" };

export default function Page() {
  return <LeaveScreen />;
}
