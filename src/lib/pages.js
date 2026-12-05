// Turns stored or freshly picked files into page canvases (images and PDFs).
import { loadImage, canvasOf } from './images.js';

let pdfPromise;
async function pdfLib() {
  pdfPromise ||= Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  });
  return pdfPromise;
}

export const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');

// Returns [{ n, canvas(), text }] where canvas() renders the page on demand.
export async function openPages(files, max = 60) {
  const pages = [];
  let total = 0;
  for (const f of files) {
    if (isPdf(f)) {
      const lib = await pdfLib();
      const doc = await lib.getDocument({ data: await f.blob.arrayBuffer(), isEvalSupported: false }).promise;
      total += doc.numPages;
      for (let i = 1; i <= doc.numPages && pages.length < max; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const text = content.items.map((t) => t.str + (t.hasEOL ? '\n' : ' ')).join('').replace(/[ \t]+/g, ' ').trim();
        pages.push({
          n: pages.length + 1, text,
          canvas: async () => {
            const base = page.getViewport({ scale: 1 });
            const vp = page.getViewport({ scale: Math.min(2.4, 1600 / Math.max(base.width, base.height)) });
            const c = canvasOf(vp.width, vp.height);
            await page.render({ canvasContext: c.getContext('2d'), viewport: vp, background: '#fff' }).promise;
            return c;
          },
        });
      }
    } else {
      total += 1;
      if (pages.length < max) pages.push({ n: pages.length + 1, text: '', canvas: () => loadImage(f.blob) });
    }
  }
  pages.total = total;
  return pages;
}
