import type { Metadata } from "next";
import { InventoryScreen } from "@/components/screens/inventory-screen";

export const metadata: Metadata = { title: "Kit" };

export default function Page() {
  return <InventoryScreen />;
}
