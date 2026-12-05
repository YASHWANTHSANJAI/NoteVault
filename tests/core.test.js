import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRequest, runTask, AiError } from '../server/aiCore.js';
import { handle } from '../server/handler.js';
import { parseNeed, recommend, search, tokens } from '../src/lib/search.js';
import { localTopics } from '../src/lib/topics.js';
import { sanitize, DEFAULT_SETTINGS } from '../src/lib/themes.js';

const note = (id, o) => ({ id, title: '', subject: '', topics: [], tags: [], summary: '', searchText: '', dept: 'ECE', semester: '5', type: 'notes', upvotes: [], downloads: 0, legibility: 80, ...o });
const notes = [
  note('a', { title: 'DFT and FFT notes', subject: 'Digital Signal Processing', searchText: 'butterfly diagram radix' }),
  note('b', { title: 'End semester paper', subject: 'Digital Signal Processing', type: 'paper', searchText: 'compute the FFT' }),
  note('c', { title: 'Trees and graphs', subject: 'Data Structures', dept: 'CSE', semester: '3' }),
];

test('search looks inside note text and expands short forms', () => {
  assert.deepEqual(search(notes, 'butterfly').map((n) => n.id), ['a']);
  assert.equal(search(notes, 'dsp').length, 2);
  assert.equal(search(notes, 'zzzz').length, 0);
});
test('Indian scripts are tokenised as whole words', () => {
  assert.deepEqual(tokens('மின்னணு குறிப்புகள்'), ['மின்னணு', 'குறிப்புகள்']);
});
test('finder understands type and semester', () => {
  assert.deepEqual(parseNeed('DSP question papers for sem 5'), { semester: '5', type: 'paper', words: ['dsp'] });
  assert.equal(recommend(notes, 'DSP question papers for sem 5')[0].note.id, 'b');
  assert.equal(recommend(notes, 'quantum chemistry').length, 0);
});
test('exam lab counts whole topics only', () => {
  const papers = [{ searchText: 'compute the FFT of x' }, { searchText: 'FFT and aliasing' }];
  const out = localTopics(papers, [{ topics: ['FFT', 'Aliasing', 'DF'] }]);
  assert.deepEqual(out.map((t) => [t.topic, t.count]), [['FFT', 2], ['Aliasing', 1]]);
});
test('imported looks are cleaned', () => {
  const s = sanitize({ suit: 'nope', accent: 'url(x)', glow: 900, shape: 'sharp' });
  assert.equal(s.suit, DEFAULT_SETTINGS.suit);
  assert.equal(s.accent, null);
  assert.equal(s.glow, 100);
  assert.equal(s.shape, 'sharp');
});
test('AI requests are validated', () => {
  assert.throws(() => buildRequest('toString', {}), AiError);
  assert.throws(() => buildRequest('scan', { pages: [{ n: 1, image: 'http://x' }] }), AiError);
  const r = buildRequest('scan', { pages: [{ n: 1, image: 'data:image/jpeg;base64,AAAA' }] });
  assert.equal(r.body.contents[0].parts.length, 2);
  assert.ok(r.body.generationConfig.responseSchema);
});
test('AI falls back to the next model and parses the answer', async () => {
  const seen = [];
  const fetcher = async (url) => {
    seen.push(url);
    return seen.length === 1
      ? { ok: false, status: 429, json: async () => ({}) }
      : { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: '{"picks":[],"plan":"x"}' }] } }] }) };
  };
  const out = await runTask({ task: 'find', payload: { need: 'x' }, key: 'k', fetcher });
  assert.equal(seen.length, 2);
  assert.equal(out.data.plan, 'x');
});
test('server AI stays locked without a signed-in user', async () => {
  const env = { GEMINI_API_KEY: 'k', VITE_FIREBASE_API_KEY: 'f' };
  assert.equal((await handle({ method: 'POST', body: {} }, env)).status, 401);
  assert.equal((await handle({ method: 'POST', body: {} }, { GEMINI_API_KEY: 'k' })).status, 503);
  assert.deepEqual((await handle({ method: 'GET' }, {})).json, { enabled: false });
});
