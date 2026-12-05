// The upload pipeline: open pages, check quality, read text, then (optionally) ask the AI to read.
import { openPages } from './pages.js';
import { createOcr } from './ocr.js';
import { measure, filtered, dataUrl } from './images.js';
import { deepRead } from './ai.js';
import { LIMITS } from './constants.js';

export async function analyse(files, { lang, useOcr, useAi, hint }, report) {
  report('Opening pages', 0.03);
  const pages = await openPages(files, LIMITS.pages);
  if (!pages.length) throw new Error('No pages were found in those files.');
  const warnings = [];
  if (pages.total > pages.length) warnings.push(`Only the first ${pages.length} of ${pages.total} pages are read for search. The full file is still saved.`);

  let ocr = null, ocrFailed = false;
  const results = [];
  const forAi = [];
  try {
    for (let i = 0; i < pages.length; i++) {
      const p = pages[i];
      const base = 0.05 + (i / pages.length) * (useAi ? 0.6 : 0.92);
      report(`Scanning page ${p.n} of ${pages.length}`, base);
      const typed = p.text.length > 80; // PDFs with a real text layer need no OCR
      const needImage = !typed || (useAi && i < LIMITS.aiPages);
      const canvas = needImage ? await p.canvas() : null;
      const q = typed ? { score: 95, issues: [] } : measure(canvas);
      let text = p.text, confidence = typed ? 99 : null;
      if (!typed && useOcr && !ocrFailed) {
        try {
          ocr ||= await createOcr(lang);
          let r = await ocr.read(q.score < 70 ? filtered(canvas, 'clarity') : canvas);
          if (r.confidence < 55) {
            const retry = await ocr.read(filtered(canvas, 'ink'));
            if (retry.confidence > r.confidence) r = retry;
          }
          // very unsure output is noise, so keep it out of search
          text = r.confidence >= 30 ? r.text : '';
          confidence = r.confidence;
        } catch (e) {
          console.warn('OCR unavailable', e);
          ocrFailed = true;
          warnings.push('OCR could not start (check your internet connection). Pages were saved without searchable text.');
        }
      }
      const legibility = confidence == null ? q.score : Math.round(q.score * 0.4 + confidence * 0.6);
      results.push({ n: p.n, text, aiText: '', legibility, issues: q.issues.join(', ') });
      if (useAi && i < LIMITS.aiPages && canvas) {
        forAi.push({ n: p.n, image: dataUrl(q.score < 55 ? filtered(canvas, 'clarity') : canvas), ocr: text });
      }
    }
  } finally {
    await ocr?.close().catch(() => {});
  }

  let ai = null;
  if (useAi && forAi.length) {
    try {
      ai = await deepRead(forAi, hint, (done, total) => report(`AI is reading pages ${Math.min(done + 1, total)}–${Math.min(done + 3, total)}`, 0.68 + (done / total) * 0.3));
      for (const r of ai.pages) {
        const target = results.find((x) => x.n === r.n);
        if (target) Object.assign(target, { aiText: r.text, legibility: r.legibility, issues: r.issues });
      }
      if (ai.error) warnings.push(`AI stopped early: ${ai.error}`);
      if (pages.length > forAi.length) warnings.push(`AI read the first ${forAi.length} pages in detail.`);
    } catch (e) { warnings.push(`AI reading skipped: ${e.message}`); }
  }
  report('Done', 1);
  return { pages: results, ai, warnings, pageCount: pages.total };
}

export const pageText = (p) => p.aiText || p.text || '';

export function summarise(pages) {
  const scores = pages.map((p) => p.legibility).filter((v) => v != null);
  return {
    legibility: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    searchText: pages.map(pageText).join('\n').replace(/\s+/g, ' ').slice(0, 12000),
  };
}
