// On-device OCR with Tesseract. Free and private; best on printed text and neat writing.
export const OCR_LANGS = { eng: 'English', 'eng+tam': 'English + Tamil', 'eng+hin': 'English + Hindi', 'eng+tel': 'English + Telugu', 'eng+mal': 'English + Malayalam' };

export async function createOcr(lang = 'eng', onProgress) {
  const { createWorker } = await import('tesseract.js');
  let failed;
  const worker = await Promise.race([
    createWorker(lang, 1, {
      logger: (m) => m.status === 'recognizing text' && onProgress?.(m.progress),
      errorHandler: (e) => failed?.(new Error(String(e))),
    }),
    new Promise((_, rej) => { failed = rej; setTimeout(() => rej(new Error('timeout')), 60000); }),
  ]);
  return {
    read: async (canvas) => {
      const { data } = await worker.recognize(canvas);
      return { text: (data.text || '').trim(), confidence: Math.round(data.confidence || 0) };
    },
    close: () => worker.terminate(),
  };
}
