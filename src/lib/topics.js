// Exam Lab without AI: count in how many papers each catalogued topic appears (whole words only).
import { tokens } from './search.js';

const phrase = (s) => ` ${tokens(s).join(' ')} `;

export function localTopics(papers, pool) {
  const topics = new Map();
  for (const n of pool) for (const t of n.topics || []) topics.set(t.toLowerCase(), t);
  const texts = papers.map((p) => phrase(`${p.searchText} ${(p.topics || []).join(' ')}`));
  return [...topics.values()]
    .map((topic) => ({ topic, count: texts.filter((x) => x.includes(phrase(topic))).length, sample: '' }))
    .filter((t) => t.count && t.topic.trim())
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
}
