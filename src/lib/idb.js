// Tiny IndexedDB key/value store for files uploaded in demo mode (with an in-memory fallback).
const memory = new Map();
let dbPromise;
const open = () => (dbPromise ||= new Promise((res, rej) => {
  const r = indexedDB.open('notevault-demo', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('files');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
}));
const run = async (mode, fn) => {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction('files', mode);
    const req = fn(tx.objectStore('files'));
    tx.oncomplete = () => res(req?.result);
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
};
export const idb = {
  set: (k, v) => run('readwrite', (s) => s.put(v, k)).catch(() => { memory.set(k, v); }),
  get: async (k) => memory.get(k) ?? run('readonly', (s) => s.get(k)).catch(() => undefined),
  del: (k) => { memory.delete(k); return run('readwrite', (s) => s.delete(k)).catch(() => {}); },
  clear: () => { memory.clear(); return run('readwrite', (s) => s.clear()).catch(() => {}); },
};
