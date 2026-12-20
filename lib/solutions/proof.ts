import JSZip from "jszip";

export const DOC_KEY_RE = /^solutions\/proof\/[a-f0-9-]{36}\.(pdf|docx)$/;
export const MAX_DOC_BYTES = 15 * 1024 * 1024;
const MAX_TEXT = 24_000;
const MAX_INFLATED = 40 * 1024 * 1024;

/** What the file really is, from its first bytes (the browser's label is not trusted). */
export async function sniffDoc(b: Uint8Array): Promise<"pdf" | "docx" | null> {
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "pdf"; // %PDF
  if (b[0] === 0x50 && b[1] === 0x4b) {
    try {
      const zip = await JSZip.loadAsync(b);
      if (!zip.file("word/document.xml")) return null;
      // Refuse a zip that would inflate to something huge (a "zip bomb"): add up every entry's declared size.
      const entries = Object.values(zip.files) as unknown as { _data?: { uncompressedSize?: number } }[];
      if (entries.length > 3000) return null;
      const total = entries.reduce((n, e) => n + (e._data?.uncompressedSize ?? 0), 0);
      if (total > MAX_INFLATED) return null;
      return "docx";
    } catch {
      return null;
    }
  }
  return null;
}

/** Plain text of an uploaded report, capped. Returns "" when nothing readable (e.g. a scanned PDF). */
export async function extractProofText(bytes: Uint8Array, kind: "pdf" | "docx"): Promise<string> {
  try {
    let text = "";
    if (kind === "pdf") {
      const { extractText, getDocumentProxy } = await import("unpdf");
      const pdf = await getDocumentProxy(new Uint8Array(bytes));
      const out = await extractText(pdf, { mergePages: true });
      text = Array.isArray(out.text) ? out.text.join("\n") : out.text;
    } else {
      const mammoth = (await import("mammoth")).default;
      text = (await mammoth.extractRawText({ buffer: Buffer.from(bytes) })).value;
    }
    return text.replace(/\s+/g, " ").trim().slice(0, MAX_TEXT);
  } catch {
    return "";
  }
}
