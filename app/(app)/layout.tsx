import { redirect } from "next/navigation";
import { Shell } from "@/components/layout/shell";
import { localNow } from "@/lib/schedule";
import { readData } from "@/lib/server/data";
import { db } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/user";
import { StoreProvider } from "@/lib/store";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  const data = await readData(db, userId);
  return <StoreProvider data={data} now={localNow()} userId={userId}><Shell>{children}</Shell></StoreProvider>;
}
