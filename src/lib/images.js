// Canvas helpers: loading, resizing, quality measurement and readability filters.
export const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

export const toBlob = (canvas, type = 'image/jpeg', q = 0.82) =>
  new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('Could not process this image.'))), type, q));

export function resized(source, maxSide) {
  const w = source.width, h = source.height;
  const k = Math.min(1, maxSide / Math.max(w, h));
  const c = canvasOf(w * k, h * k);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

export async function loadImage(blob, maxSide = 1800) {
  let bmp;
  try { bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch { throw new Error('This image format is not supported. Use JPG, PNG or WebP.'); }
  const c = resized(bmp, maxSide);
  bmp.close?.();
  return c;
}

const grayOf = (data) => {
  const g = new Float32Array(data.length / 4);
  for (let i = 0; i < g.length; i++) g[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
  return g;
};

// Score how easy a page is to read, from contrast, sharpness and lighting.
export function measure(canvas) {
  const c = resized(canvas, 700);
  const { width: w, height: h } = c;
  const g = grayOf(c.getContext('2d').getImageData(0, 0, w, h).data);
  const hist = new Uint32Array(256);
  for (const v of g) hist[v | 0]++;
  const pct = (p) => { let acc = 0; for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc >= g.length * p) return i; } return 255; };
  const dark = pct(0.015), light = pct(0.9);
  const contrast = light - dark;
  // sharpness: how strong the strongest edges are, relative to the contrast
  const edges = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    edges.push(Math.abs(4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]));
  }
  edges.sort((a, b) => a - b);
  const sharp = (edges[Math.floor(edges.length * 0.995)] || 0) / Math.max(contrast, 30);
  const issues = [];
  if (contrast < 90) issues.push('faint writing');
  if (light < 140) issues.push('dark photo');
  if (sharp < 0.75) issues.push('blurry');
  const score = Math.round(100 * (0.5 * Math.min(1, contrast / 150) + 0.35 * Math.min(1, sharp / 1.4) + 0.15 * Math.min(1, light / 200)));
  return { score: Math.max(0, Math.min(100, score)), issues };
}

// Readability filters. "clarity" evens out shadows and boosts faint strokes.
export function filtered(canvas, mode) {
  if (mode === 'original') return canvas;
  const { width: w, height: h } = canvas;
  const out = canvasOf(w, h);
  const ctx = out.getContext('2d');
  ctx.drawImage(canvas, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  if (mode === 'night') {
    for (let i = 0; i < d.length; i += 4) {
      const v = 255 - (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      d[i] = v * 0.94 + 8; d[i + 1] = v * 0.97 + 8; d[i + 2] = v + 12;
    }
  } else {
    const g = grayOf(d);
    // integral image gives the average brightness around every pixel
    const sum = new Float64Array((w + 1) * (h + 1));
    for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { row += g[y * w + x]; sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row; } }
    const r = Math.max(8, Math.round(Math.max(w, h) / 50));
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
        const bg = (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
        const ratio = g[y * w + x] / Math.max(bg, 1); // 1 = paper, lower = ink
        const ink = Math.min(1, Math.max(0, (0.97 - ratio) * (mode === 'ink' ? 14 : 6)));
        const i = (y * w + x) * 4;
        if (mode === 'ink') { d[i] = d[i + 1] = d[i + 2] = 255 - ink * 245; }
        else {
          const lift = 255 / Math.max(bg, 60);
          for (let k = 0; k < 3; k++) d[i + k] = Math.min(255, d[i + k] * lift) * (1 - ink * 0.7);
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return out;
}

export const dataUrl = (canvas, maxSide = 1400, q = 0.72) => resized(canvas, maxSide).toDataURL('image/jpeg', q);
