// Makes the PDF bucket. With the NEON_ settings it also copies every PDF over, and checks that each one the database knows is there.
import { CreateBucketCommand, GetObjectCommand, HeadObjectCommand, paginateListObjectsV2, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import pg from "pg";

const env = process.env, Bucket = "pdf";
const open = (prefix) => new S3Client({
  forcePathStyle: true, requestChecksumCalculation: "WHEN_REQUIRED", endpoint: env[`${prefix}AWS_ENDPOINT_URL_S3`], region: env[`${prefix}AWS_REGION`],
  credentials: { accessKeyId: env[`${prefix}AWS_ACCESS_KEY_ID`], secretAccessKey: env[`${prefix}AWS_SECRET_ACCESS_KEY`] },
});
const to = open("");
const size = (Key) => to.send(new HeadObjectCommand({ Bucket, Key })).then((head) => head.ContentLength, (error) => {
  if (error.$metadata?.httpStatusCode === 404) return undefined;
  throw error;
});

await to.send(new CreateBucketCommand({ Bucket })).catch((error) => {
  if (!["BucketAlreadyOwnedByYou", "BucketAlreadyExists"].includes(error.name)) throw error;
});

if (env.NEON_AWS_ENDPOINT_URL_S3) {
  const from = open("NEON_");
  let copied = 0, there = 0;
  for await (const page of paginateListObjectsV2({ client: from }, { Bucket, Prefix: "proposals/" })) {
    for (const { Key, Size } of page.Contents ?? []) {
      if ((await size(Key)) === Size) { there++; continue; }
      const { Body } = await from.send(new GetObjectCommand({ Bucket, Key }));
      await to.send(new PutObjectCommand({ Bucket, Key, Body: await Body.transformToByteArray(), ContentType: "application/pdf" }));
      copied++;
    }
  }
  const db = new pg.Client({ connectionString: env.DATABASE_URL });
  await db.connect();
  const { rows } = await db.query("SELECT id, name FROM proposal_files WHERE ready_at IS NOT NULL");
  await db.end();
  const missing = [];
  for (const { id, name } of rows) if ((await size(`proposals/${id}.pdf`)) === undefined) missing.push(name);
  console.log(`PDFs: ${copied} copied, ${there} already here. The database knows ${rows.length}, and ${missing.length} of them are missing.`);
  if (missing.length) { console.error(`Missing: ${missing.join(", ")}`); process.exitCode = 1; }
}
