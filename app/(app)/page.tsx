import type { Metadata } from "next";
import { HomeScreen } from "@/components/screens/home-screen";
import { readActivity } from "@/lib/server/activity";
import { db } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/user";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Page() {
  const userId = await currentUserId();
  return <HomeScreen activity={userId ? readActivity(db, userId) : Promise.resolve([])} />;
}
