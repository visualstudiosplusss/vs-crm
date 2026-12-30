import type { Metadata } from "next";
import { InventoryScreen } from "@/components/screens/inventory-screen";

export const metadata: Metadata = { title: "Inventory" };

export default function Page() {
  return <InventoryScreen />;
}
