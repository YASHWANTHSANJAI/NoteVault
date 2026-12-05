// Browser side of the AI features.
import { runTask, MAX_IMAGES } from '../../server/aiCore.js';
import { api } from './api.js';

export { MAX_IMAGES };
const KEY = 'notevault-gemini-key';
export const getOwnKey = () => { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } };
export function setOwnKey(v) {
  try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* storage unavailable */ }
  dispatchEvent(new Event('notevault-ai'));
}

let serverState;
const serverEnabled = () => (serverState ||= fetch('/api/ai').then((r) => r.json()).then((d) => Boolean(d.enabled)).catch(() => false));

export const aiAvailable = async () => Boolean(getOwnKey()) || serverEnabled();

export async function askAi(task, payload) {
  const own = getOwnKey();
  if (own) return runTask({ task, payload, key: own });
  if (!(await serverEnabled())) throw new Error('AI is off. Add a free Gemini key in Customise → AI.');
  const token = await api.idToken();
  const res = await fetch('/api/ai', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ task, payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || (res.status === 413 ? 'Those pages are too large to send.' : 'The AI request failed.'));
  return data;
}

// Read many pages in small batches and merge the answers.
export async function deepRead(pages, hint, onProgress) {
  const out = { title: '', subject: '', summary: '', topics: [], questions: [], pages: [] };
  const size = 3;
  for (let i = 0; i < pages.length; i += size) {
    const batch = pages.slice(i, i + size);
    onProgress?.(i, pages.length);
    let data;
    try { ({ data } = await askAi('scan', { pages: batch, hint })); }
    catch (e) { if (!out.pages.length) throw e; out.error = e.message; break; } // keep what was already read
    out.title ||= data.title; out.subject ||= data.subject;
    out.summary = [out.summary, data.summary].filter(Boolean).join(' ').slice(0, 900);
    out.topics = [...new Set([...out.topics, ...(data.topics || [])])].slice(0, 12);
    out.questions = [...new Set([...out.questions, ...(data.questions || [])])].slice(0, 10);
    batch.forEach((p, j) => {
      const r = data.pages?.find((x) => x.n === p.n) || data.pages?.[j];
      if (r) out.pages.push({ n: p.n, text: r.text || '', legibility: Math.max(0, Math.min(100, r.legibility ?? 50)), issues: r.issues || '' });
    });
  }
  onProgress?.(pages.length, pages.length);
  return out;
}
