import "server-only";
import { DeleteObjectsCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const Bucket = "pdf";
const Key = (id: string) => `proposals/${id}.pdf`;
const MINUTES = 5 * 60;

// Address and region come from the AWS_* variables that Neon provides. The keys are named here,
// because Vercel adds a session token of its own that would otherwise be sent along with them.
const s3 = new S3Client({
  forcePathStyle: true,
  requestChecksumCalculation: "WHEN_REQUIRED",
  credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "", secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "" },
});

/** A short-lived link the browser sends one PDF of exactly `size` bytes to. It skips the server, which only takes small requests. */
export const uploadLink = (id: string, size: number) =>
  getSignedUrl(s3, new PutObjectCommand({ Bucket, Key: Key(id), ContentType: "application/pdf", ContentLength: size }), {
    expiresIn: MINUTES, signableHeaders: new Set(["content-type", "content-length", "host"]),
  });

/** A short-lived link that shows a PDF, or saves it under its own name. */
export const openLink = (id: string, name: string, download: boolean) =>
  getSignedUrl(s3, new GetObjectCommand({
    Bucket, Key: Key(id), ResponseContentType: "application/pdf", ResponseContentDisposition: `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(name)}`,
  }), { expiresIn: MINUTES });

/** Checks what was really stored: a PDF of the size that was announced. */
export async function isStoredPdf(id: string, size: number): Promise<boolean> {
  try {
    const { Body, ContentRange } = await s3.send(new GetObjectCommand({ Bucket, Key: Key(id), Range: "bytes=0-4" }));
    return (await Body?.transformToString()) === "%PDF-" && Number(ContentRange?.split("/")[1]) === size;
  } catch (error) {
    if ((error as Error).name === "NoSuchKey") return false;
    throw error;
  }
}

/** Removes PDFs nobody can reach any more. A failure only leaves an unused file behind, so it is logged. */
export async function removePdfs(ids: string[]) {
  if (!ids.length) return;
  await s3.send(new DeleteObjectsCommand({ Bucket, Delete: { Objects: ids.map((id) => ({ Key: Key(id) })) } }))
    .catch((error) => console.error("Could not remove PDFs", ids, error));
}
