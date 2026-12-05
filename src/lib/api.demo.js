// Demo backend: same interface as api.firebase.js, stored in this browser.
import { seed, drawSample } from './demoSeed.js';
import { idb } from './idb.js';
import { LIMITS } from './constants.js';

const KEY = 'notevault-demo-v1';
let state;
try { state = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { state = seed(); }
const listeners = new Set();
const save = () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { console.warn('Browser storage is full; recent demo changes will be lost on reload.'); }
  listeners.forEach((fn) => fn());
};
const watch = (get, cb) => {
  const fn = () => cb(structuredClone(get()));
  listeners.add(fn); fn();
  return () => listeners.delete(fn);
};
const uid = () => Math.random().toString(36).slice(2, 10);
const later = (fn) => new Promise((res, rej) => setTimeout(() => { try { res(fn()); } catch (e) { rej(e); } }, 100));
const toggle = (arr, id, on) => (on ? [...new Set([...arr, id])] : arr.filter((x) => x !== id));
const find = (id) => state.notes.find((n) => n.id === id);

const authListeners = new Set();
const setSession = (s) => { state.session = s; save(); authListeners.forEach((fn) => fn(s)); };
const emailLogin = (email) => {
  const key = email.trim().toLowerCase();
  state.accounts[key] ||= 'u_' + uid();
  setSession({ uid: state.accounts[key], email: key, name: '' });
};

export const demoApi = {
  maxUploadMB: LIMITS.storageMB,
  onAuth: (cb) => { authListeners.add(cb); cb(state.session); return () => authListeners.delete(cb); },
  idToken: async () => null,
  signInGoogle: () => later(() => emailLogin('demo.student@college.edu')),
  signInEmail: (email) => later(() => emailLogin(email)),
  signUpEmail: (email) => later(() => emailLogin(email)),
  signOut: () => later(() => setSession(null)),
  resetDemo: async () => { await idb.clear(); state = seed(); save(); authListeners.forEach((fn) => fn(null)); },

  watchUser: (id, cb) => watch(() => state.users[id] || null, cb),
  createProfile: (id, data) => later(() => { state.users[id] = { id, ...data, shelf: [] }; save(); }),
  updateProfile: (id, data) => later(() => { Object.assign(state.users[id], data); save(); }),
  shelve: (id, noteId, on) => later(() => { state.users[id].shelf = toggle(state.users[id].shelf || [], noteId, on); save(); }),

  watchNotes: (cb) => watch(() => [...state.notes].sort((a, b) => b.createdAt - a.createdAt), cb),
  watchNote: (id, cb) => watch(() => find(id) || null, cb),
  createNote: async (meta, content, files, onProgress) => {
    const id = uid();
    for (let i = 0; i < files.length; i++) { await idb.set(`${id}/${i}`, files[i].blob); onProgress?.((i + 1) / files.length); }
    state.notes.push({
      ...meta, id, storage: 'demo', files: files.map((f) => ({ name: f.name, type: f.type, size: f.blob.size })),
      upvotes: [], reports: [], downloads: 0, status: 'ready', createdAt: Date.now(),
    });
    state.contents[id] = content; save(); return id;
  },
  getContent: async (id) => structuredClone(state.contents[id] || { pages: [] }),
  saveContent: (id, content, meta) => later(() => { state.contents[id] = content; if (meta) Object.assign(find(id), meta); save(); }),
  getFiles: async (note) => Promise.all(note.files.map(async (f, i) => {
    const blob = note.sample ? await drawSample(note.id, i) : await idb.get(`${note.id}/${i}`);
    if (!blob) throw new Error('This demo file is no longer stored in your browser.');
    return { name: f.name, type: f.type, blob };
  })),
  vote: (id, u, on) => later(() => { const n = find(id); n.upvotes = toggle(n.upvotes, u, on); save(); }),
  report: (id, u) => later(() => { const n = find(id); n.reports = toggle(n.reports, u, true); save(); }),
  countDownload: (id) => later(() => { find(id).downloads += 1; save(); }),
  deleteNote: async (note) => {
    await Promise.all(note.files.map((_, i) => idb.del(`${note.id}/${i}`)));
    state.notes = state.notes.filter((n) => n.id !== note.id); delete state.contents[note.id]; save();
  },
};
