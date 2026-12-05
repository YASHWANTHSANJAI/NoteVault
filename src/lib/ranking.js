import { noteScore } from './constants.js';

// Ranks are worked out from the uploads themselves, so nobody can edit their own score.
export function contributors(notes) {
  const map = new Map();
  for (const n of notes) {
    const u = map.get(n.authorId) || { id: n.authorId, name: n.authorName, uploads: 0, upvotes: 0, downloads: 0, pts: 0 };
    u.uploads += 1; u.upvotes += n.upvotes.length; u.downloads += n.downloads || 0; u.pts += noteScore(n);
    map.set(n.authorId, u);
  }
  return [...map.values()].sort((a, b) => b.pts - a.pts);
}
