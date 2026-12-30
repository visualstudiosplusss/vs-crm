import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/server/db";
import { withinLimit } from "@/lib/server/limit";
import { openLink } from "@/lib/server/storage";
import { currentUserId } from "@/lib/server/user";

/** Opens a proposal PDF, or downloads it with ?download: checks who is asking, then hands over a link that works for a few minutes. */
export async function GET(request: Request, { params }: RouteContext<"/files/[id]">) {
  const userId = await currentUserId();
  if (!userId) redirect("/login");
  if (!(await withinLimit(db, `open:${userId}`, 60, 60))) return new Response("Too many files opened. Wait a minute.", { status: 429 });
  const id = z.uuid().safeParse((await params).id).data;
  const file = id && (await db.proposalFile.findFirst({ where: { id, readyAt: { not: null }, OR: [{ projectId: { not: null } }, { uploadedById: userId }] } }));
  if (!file) return new Response("This PDF no longer exists.", { status: 404 });
  redirect(await openLink(file.id, file.name, new URL(request.url).searchParams.has("download")));
}
