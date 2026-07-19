import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export interface PageText {
  page: number;
  text: string;
}

// pdfjs-dist directly, in "recovery" mode: unlike pdf-parse (which bundles a
// frozen 2017-era pdf.js with no error recovery), this tolerates malformed
// cross-reference tables/streams that are common in real-world PDFs from
// various export tools, instead of hard-failing the whole upload.
export async function extractPages(buffer: Buffer): Promise<PageText[]> {
  const loadingTask = getDocument({
    data: new Uint8Array(buffer),
    stopAtErrors: false,
    disableFontFace: true,
    useSystemFonts: false,
  });

  const doc = await loadingTask.promise;
  const pages: PageText[] = [];

  for (let i = 1; i <= doc.numPages; i++) {
    try {
      const page = await doc.getPage(i);
      const textContent = await page.getTextContent();
      const text = textContent.items.map((item: any) => item.str ?? "").join(" ");
      pages.push({ page: i, text });
      page.cleanup();
    } catch {
      // A single malformed page shouldn't fail the whole document.
      pages.push({ page: i, text: "" });
    }
  }

  await doc.cleanup();
  await loadingTask.destroy();
  return pages;
}

export interface Chunk {
  page: number;
  chunkIndex: number;
  text: string;
}

const CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 150;

export function chunkPages(pages: PageText[]): Chunk[] {
  const chunks: Chunk[] = [];
  let globalIndex = 0;

  for (const { page, text } of pages) {
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean) continue;

    let start = 0;
    while (start < clean.length) {
      const end = Math.min(start + CHUNK_SIZE, clean.length);
      const slice = clean.slice(start, end).trim();
      if (slice.length > 20) {
        chunks.push({ page, chunkIndex: globalIndex++, text: slice });
      }
      if (end === clean.length) break;
      start = end - CHUNK_OVERLAP;
    }
  }

  return chunks;
}
