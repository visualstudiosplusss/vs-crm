import type { PDFDict, PDFRawStream } from "pdf-lib";

// Sharp on a large screen or an A4 print, and far smaller than a camera's own size.
const LONGEST_SIDE = 2000;
const QUALITY = 0.8;

/** The same PDF with its big photos made smaller. Text, links and drawings stay as they are. Gives the original back when that is smaller or cannot be read. */
export async function compressPdf(file: File): Promise<Blob> {
  try {
    // Loaded on first use, because most visits never add a PDF.
    const { PDFDocument, PDFName, PDFRawStream } = await import("pdf-lib");
    const pdf = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
    const name = (dict: PDFDict, key: string) => dict.lookup(PDFName.of(key))?.toString();

    for (const [ref, object] of pdf.context.enumerateIndirectObjects()) {
      if (!(object instanceof PDFRawStream) || name(object.dict, "Subtype") !== "/Image" || name(object.dict, "Filter") !== "/DCTDecode") continue;
      // Colours that a JPEG from the browser cannot hold (print colours, colour keys) stay untouched.
      if (object.dict.has(PDFName.of("Decode")) || object.dict.has(PDFName.of("DecodeParms")) || /^\[/.test(name(object.dict, "Mask") ?? "") || colours(object.contents) !== 3) continue;
      const small = await shrink(object);
      if (!small || small.bytes.length >= object.contents.length) continue;
      const dict = object.dict.clone(pdf.context);
      dict.set(PDFName.of("Width"), pdf.context.obj(small.width));
      dict.set(PDFName.of("Height"), pdf.context.obj(small.height));
      dict.set(PDFName.of("Length"), pdf.context.obj(small.bytes.length));
      pdf.context.assign(ref, PDFRawStream.of(dict, small.bytes));
    }
    const saved = await pdf.save({ useObjectStreams: true });
    return saved.length < file.size ? new Blob([saved as Uint8Array<ArrayBuffer>], { type: "application/pdf" }) : file;
  } catch {
    // Locked or unusual PDFs go up as they are.
    return file;
  }
}

async function shrink({ contents }: PDFRawStream) {
  // Colour values are copied as they are, because the PDF's own colour profile still applies to them.
  const image = await createImageBitmap(new Blob([contents as Uint8Array<ArrayBuffer>], { type: "image/jpeg" }), { colorSpaceConversion: "none", imageOrientation: "none" }).catch(() => undefined);
  if (!image) return undefined;
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return undefined;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", QUALITY));
  return blob ? { bytes: new Uint8Array(await blob.arrayBuffer()), width: canvas.width, height: canvas.height } : undefined;
}

/** How many colour channels a JPEG has: 1 grey, 3 colour, 4 print. */
export function colours(jpeg: Uint8Array): number | undefined {
  for (let i = 2; i + 9 < jpeg.length && jpeg[i] === 0xff; ) {
    const marker = jpeg[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return jpeg[i + 9];
    i += 2 + (jpeg[i + 2] << 8) + jpeg[i + 3];
  }
  return undefined;
}
