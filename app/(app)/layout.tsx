import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Shell } from "@/components/layout/shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await cookies()).has("user")) redirect("/login");
  return <Shell>{children}</Shell>;
}
