import type { Metadata } from "next";
import { TodosScreen } from "@/components/screens/todos-screen";

export const metadata: Metadata = { title: "To-dos" };

export default function Page() {
  return <TodosScreen />;
}
