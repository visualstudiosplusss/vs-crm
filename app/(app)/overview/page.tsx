import type { Metadata } from "next";
import { z } from "zod";
import { OverviewScreen } from "@/components/screens/overview-screen";
import { readActivity } from "@/lib/server/activity";
import { db } from "@/lib/server/db";
import { currentUserId } from "@/lib/server/user";

export const metadata: Metadata = { title: "Project timeline" };

export default async function Page({ searchParams }: { searchParams: Promise<{ project?: string | string[] }> }) {
  const project = z.uuid().safeParse((await searchParams).project).data;
  const userId = await currentUserId();
  return <OverviewScreen project={project} activity={userId ? readActivity(db, userId, project) : Promise.resolve([])} />;
}
