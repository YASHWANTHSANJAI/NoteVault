export const DEFAULT_COLLEGE = 'Kalasalingam Academy of Research and Education';
export const DEPARTMENTS = ['ECE', 'CSE', 'EEE', 'MECH', 'CIVIL', 'IT', 'AI & DS', 'BIOTECH', 'Common', 'Other'];
export const SEMESTERS = ['1', '2', '3', '4', '5', '6', '7', '8'];
export const TYPES = {
  notes: 'Notes',
  paper: 'Question paper',
  lab: 'Lab manual',
  assignment: 'Assignment',
  syllabus: 'Syllabus',
};
export const SENIORCONNECT_URL = 'https://senior-connect-sigma.vercel.app';
export const REPORT_LIMIT = 3;

export const LIMITS = {
  pages: 30,          // pages processed per upload
  aiPages: 12,        // pages the AI reads in detail
  chunkMB: 10,        // total upload size when files live in Firestore
  storageMB: 25,      // total upload size when files live in Firebase Storage
};

export const POINTS = { upload: 10, upvote: 5, download: 1 };
export const noteScore = (n) => POINTS.upload + (n.upvotes?.length || 0) * POINTS.upvote + (n.downloads || 0) * POINTS.download;

export const RANKS = [
  { min: 500, name: 'Vault Master' },
  { min: 200, name: 'Archivist' },
  { min: 80, name: 'Curator' },
  { min: 20, name: 'Contributor' },
  { min: 0, name: 'Reader' },
];
export const rankOf = (p) => RANKS.find((r) => p >= r.min).name;

export const legibilityLabel = (score) => {
  if (score == null) return { text: 'Not checked', tone: 'ghost' };
  if (score >= 75) return { text: 'Clear', tone: 'ok' };
  if (score >= 45) return { text: 'Readable', tone: 'mid' };
  return { text: 'Hard to read', tone: 'low' };
};

export const timeAgo = (ms) => {
  const s = Math.max(1, Math.floor((Date.now() - ms) / 1000));
  if (s < 60) return 'just now';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(ms).toLocaleDateString();
};

export const fmtSize = (b = 0) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export const initials = (name = '') =>
  name.replace(/\(.*?\)/g, ' ').split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w)).slice(0, 2).map((w) => [...w][0].toUpperCase()).join('') || '?';
