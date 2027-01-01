import type { Metadata } from "next";
import { ReportScreen } from "@/components/screens/report-screen";
import { localNow } from "@/lib/schedule";
import { readDay } from "@/lib/server/activity";
import { db } from "@/lib/server/db";
import { changeDay } from "@/lib/server/input";
import { currentUserId } from "@/lib/server/user";

export const metadata: Metadata = { title: "Daily report" };

export default async function Page({ searchParams }: { searchParams: Promise<{ day?: string | string[] }> }) {
  const userId = await currentUserId(), today = localNow().slice(0, 10);
  const asked = changeDay.safeParse((await searchParams).day).data;
  const day = asked && asked < today ? asked : today;
  return <ReportScreen day={day} activity={userId ? await readDay(db, userId, day) : []} />;
}
