import { finishUpload, startUpload } from "./actions";
import { compressPdf } from "./compress-pdf";
import { MAX_PDF_MB } from "./schedule";
import type { ProposalFile } from "./types";

// Bigger files can use up a phone's memory while they are compressed.
const MAX_ORIGINAL_MB = 100;

/** Makes a PDF smaller and sends it to storage. Throws an Error with a message for the person when it cannot be used. */
export async function uploadPdf(file: File): Promise<ProposalFile> {
  if (file.size > MAX_ORIGINAL_MB * 1024 * 1024) throw new Error(`${file.name} is over ${MAX_ORIGINAL_MB} MB.`);
  if ((await file.slice(0, 5).text()) !== "%PDF-") throw new Error(`${file.name} is not a PDF.`);
  const pdf = await compressPdf(file);
  if (pdf.size > MAX_PDF_MB * 1024 * 1024) throw new Error(`${file.name} is still over ${MAX_PDF_MB} MB after compressing it.`);
  const failed = new Error(`${file.name} could not be uploaded. Check your connection and try again.`);
  const start = await startUpload({ name: file.name, size: pdf.size }).catch(() => { throw failed; });
  if ("error" in start) throw new Error(start.error);
  const sent = await fetch(start.url, { method: "PUT", headers: { "Content-Type": "application/pdf" }, body: pdf }).catch(() => { throw failed; });
  if (!sent.ok) throw failed;
  const done = await finishUpload(start.id).catch(() => { throw failed; });
  if ("error" in done) throw new Error(done.error);
  return done;
}
