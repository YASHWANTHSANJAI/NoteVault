// Local search and ranking. Works with no AI, and builds the shortlist the AI chooses from.
const STOP = new Set('a an and any are about at be best can for from get give have help i in is it me my need needs of on or please pls related some study that the to want with what which find show material materials exam tomorrow'.split(' '));

// Common engineering short forms, expanded both ways.
const ALIASES = [
  ['dsp', 'digital signal processing'], ['vlsi', 'very large scale integration'], ['edc', 'electronic devices circuits'],
  ['de', 'digital electronics'], ['dsa', 'data structures algorithms'], ['dbms', 'database management'],
  ['os', 'operating systems'], ['cn', 'computer networks'], ['oops', 'object oriented programming'],
  ['em', 'electromagnetic'], ['mp', 'microprocessor'], ['mc', 'microcontroller'], ['maths', 'mathematics'],
  ['pyq', 'question paper'], ['qp', 'question paper'],
];

export const tokens = (text = '') => (String(text).toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []);

export function parseNeed(need = '') {
  const low = need.toLowerCase();
  const sem = low.match(/\b(?:sem(?:ester)?)\s*([1-8])\b/) || low.match(/\b([1-8])(?:st|nd|rd|th)\s*sem/);
  let type = null;
  if (/\b(pyq|qp|question\s*papers?|previous\s*year)\b/.test(low)) type = 'paper';
  else if (/\blab\b|\bmanual\b|\bpracticals?\b/.test(low)) type = 'lab';
  else if (/\bassignments?\b/.test(low)) type = 'assignment';
  else if (/\bsyllabus\b/.test(low)) type = 'syllabus';
  else if (/\bnotes?\b/.test(low)) type = 'notes';
  const cleaned = low
    .replace(/\b(?:sem(?:ester)?)\s*[1-8]\b|\b[1-8](?:st|nd|rd|th)\s*sem(?:ester)?\b/g, ' ')
    .replace(/\b(pyqs?|qp|question\s*papers?|previous\s*year|notes?|lab manual|assignments?|syllabus)\b/g, ' ');
  const words = tokens(cleaned).filter((w) => !STOP.has(w) && w.length > 1);
  return { semester: sem ? sem[1] : null, type, words };
}

const expand = (word) => {
  const extra = [];
  for (const [short, long] of ALIASES) if (word === short) extra.push(...long.split(' '));
  return [word, ...extra];
};

const WEIGHTS = [['title', 8], ['subject', 7], ['topics', 5], ['tags', 4], ['summary', 3], ['dept', 2], ['searchText', 1]];

function matchScore(note, words) {
  let total = 0, hits = 0;
  const fields = WEIGHTS.map(([f, w]) => {
    const raw = Array.isArray(note[f]) ? note[f].join(' ') : note[f] || '';
    return [new Set(tokens(raw)), w];
  });
  for (const word of words) {
    const variants = expand(word);
    let best = 0;
    for (const [set, w] of fields) {
      const found = variants.some((v) => set.has(v) || (v.length > 3 && [...set].some((t) => t.startsWith(v))));
      if (found) best += w;
    }
    if (best) hits += 1;
    total += best;
  }
  return words.length ? total * (hits / words.length) : 0;
}

export const quality = (n) => (n.upvotes?.length || 0) * 2 + Math.min(n.downloads || 0, 50) * 0.2 + (n.legibility ?? 60) / 25;

export function search(notes, text) {
  const words = tokens(text).filter((w) => !STOP.has(w));
  const use = words.length ? words : tokens(text);
  if (!use.length) return notes;
  return notes
    .map((n) => ({ n, s: matchScore(n, use) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || quality(b.n) - quality(a.n))
    .map((x) => x.n);
}

// Rank notes for a free-text need. Returns [{ note, match (0-99), reasons[] }].
export function recommend(notes, need, prefs = {}, limit = 6) {
  const p = parseNeed(need);
  const scored = notes.map((note) => {
    const text = matchScore(note, p.words);
    if (p.words.length && !text) return null;
    if (!p.words.length && p.type && note.type !== p.type) return null;
    if (!p.words.length && p.semester && note.semester !== p.semester) return null;
    if (!p.words.length && !p.type && !p.semester) return null;
    let s = text * 3 + quality(note);
    const reasons = [];
    if (text) reasons.push('Matches your topic');
    if (p.type) { if (note.type === p.type) { s += 25; reasons.push('Right kind of material'); } else s -= 12; }
    if (p.semester) { if (note.semester === p.semester) { s += 20; reasons.push(`Semester ${p.semester}`); } else s -= 10; }
    if (prefs.dept && note.dept === prefs.dept) { s += 6; reasons.push('Your department'); }
    if ((note.upvotes?.length || 0) >= 3) reasons.push(`${note.upvotes.length} upvotes`);
    if ((note.legibility ?? 0) >= 75) reasons.push('Clear to read');
    return { note, s, reasons };
  }).filter(Boolean).sort((a, b) => b.s - a.s).slice(0, limit);
  const top = scored[0]?.s || 1;
  return scored.map((x) => ({ note: x.note, reasons: x.reasons, match: Math.max(20, Math.min(99, Math.round((x.s / top) * 95))) }));
}

export function snippet(note, query, len = 150) {
  const words = tokens(query).filter((w) => !STOP.has(w) && w.length > 1);
  const src = (note.searchText || '').replace(/\s+/g, ' ');
  const low = src.toLowerCase();
  const at = words.map((w) => low.indexOf(w)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
  if (at === undefined) return null;
  const start = Math.max(0, at - 40);
  return (start ? '…' : '') + src.slice(start, start + len) + (start + len < src.length ? '…' : '');
}
