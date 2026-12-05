import { initializeApp } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut,
} from 'firebase/auth';
import {
  getFirestore, collection, doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, onSnapshot, query, where, limit,
  serverTimestamp, arrayUnion, arrayRemove, increment, Bytes,
} from 'firebase/firestore';
import { getStorage, ref, uploadBytes, getBytes, deleteObject } from 'firebase/storage';
import { LIMITS } from './constants.js';

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
};
export const firebaseConfigured = Boolean(config.apiKey && config.projectId);

// Where files go. Firestore chunks work on the free Spark plan; Firebase Storage needs the Blaze plan.
const useStorage = env.VITE_USE_FIREBASE_STORAGE === 'true';
const CHUNK = 700 * 1024;

let auth, db, storage;
if (firebaseConfigured) {
  const app = initializeApp(config);
  auth = getAuth(app);
  db = getFirestore(app);
  if (useStorage) storage = getStorage(app);
}

const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === 'number' ? t : Date.now());
const withId = (d) => ({ id: d.id, ...d.data() });
const norm = (d) => { const x = withId(d); x.createdAt = ms(x.createdAt); return x; };
const noteRef = (id) => doc(db, 'notes', id);
const chunkId = (file, part) => `${file}_${String(part).padStart(3, '0')}`;
const storagePath = (note, i) => `notes/${note.authorId}/${note.id}/${i}`;
const fail = (cb) => (e) => { console.error(e); cb(null, e); };

async function removeFiles(note) {
  if (note.storage === 'storage') {
    if (!storage) return;
    await Promise.all((note.files || []).map((_, i) => deleteObject(ref(storage, storagePath(note, i))).catch(() => {})));
  } else {
    const snap = await getDocs(collection(db, 'notes', note.id, 'chunks'));
    for (const c of snap.docs) await deleteDoc(c.ref);
  }
}

export const firebaseApi = {
  maxUploadMB: useStorage ? LIMITS.storageMB : LIMITS.chunkMB,
  onAuth: (cb) => onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, email: u.email, name: u.displayName } : null)),
  idToken: async () => (await auth.currentUser?.getIdToken()) || null,
  signInGoogle: () => signInWithPopup(auth, new GoogleAuthProvider()),
  signInEmail: (email, pw) => signInWithEmailAndPassword(auth, email, pw),
  signUpEmail: (email, pw) => createUserWithEmailAndPassword(auth, email, pw),
  signOut: () => signOut(auth),

  watchUser: (uid, cb) => onSnapshot(doc(db, 'users', uid), (d) => cb(d.exists() ? withId(d) : null), fail(cb)),
  createProfile: (uid, data) => setDoc(doc(db, 'users', uid), { ...data, shelf: [], createdAt: serverTimestamp() }),
  updateProfile: (uid, data) => updateDoc(doc(db, 'users', uid), data),
  shelve: (uid, noteId, on) => updateDoc(doc(db, 'users', uid), { shelf: on ? arrayUnion(noteId) : arrayRemove(noteId) }),

  watchNotes: (cb) => onSnapshot(
    // sorted here rather than in the query, so no composite index has to be created
    query(collection(db, 'notes'), where('status', '==', 'ready'), limit(1000)),
    (s) => cb(s.docs.map(norm).sort((a, b) => b.createdAt - a.createdAt)), (e) => { console.error(e); cb([], e); }),
  watchNote: (id, cb) => onSnapshot(noteRef(id), (d) => cb(d.exists() ? norm(d) : null), fail(cb)),

  createNote: async (meta, content, files, onProgress) => {
    const r = doc(collection(db, 'notes'));
    const fields = {
      ...meta, storage: useStorage ? 'storage' : 'firestore',
      files: files.map((f) => ({ name: f.name, type: f.type, size: f.blob.size, parts: Math.max(1, Math.ceil(f.blob.size / CHUNK)) })),
      upvotes: [], reports: [], downloads: 0, status: 'uploading',
    };
    const note = { ...fields, id: r.id };
    await setDoc(r, { ...fields, createdAt: serverTimestamp() });
    try {
      const total = fields.files.reduce((a, f) => a + (useStorage ? 1 : f.parts), 0);
      let done = 0;
      for (let i = 0; i < files.length; i++) {
        if (useStorage) {
          await uploadBytes(ref(storage, storagePath(note, i)), files[i].blob, { contentType: files[i].type });
          onProgress?.(++done / total);
        } else {
          const bytes = new Uint8Array(await files[i].blob.arrayBuffer());
          for (let p = 0; p < fields.files[i].parts; p++) {
            await setDoc(doc(db, 'notes', r.id, 'chunks', chunkId(i, p)), { data: Bytes.fromUint8Array(bytes.subarray(p * CHUNK, (p + 1) * CHUNK)) });
            onProgress?.(++done / total);
          }
        }
      }
      await setDoc(doc(db, 'notes', r.id, 'content', 'main'), content);
      await updateDoc(r, { status: 'ready' });
    } catch (e) {
      await removeFiles(note).catch(() => {});
      await deleteDoc(r).catch(() => {});
      throw e;
    }
    return r.id;
  },
  getContent: async (id) => (await getDoc(doc(db, 'notes', id, 'content', 'main'))).data() || { pages: [] },
  saveContent: async (id, content, meta) => {
    await setDoc(doc(db, 'notes', id, 'content', 'main'), content);
    if (meta) await updateDoc(noteRef(id), meta);
  },
  getFiles: async (note) => {
    const out = [];
    for (let i = 0; i < note.files.length; i++) {
      const f = note.files[i];
      let parts;
      if (note.storage === 'storage') {
        if (!storage) throw new Error('This file is in Firebase Storage. Turn on VITE_USE_FIREBASE_STORAGE.');
        parts = [await getBytes(ref(storage, storagePath(note, i)))];
      } else {
        parts = await Promise.all(Array.from({ length: f.parts }, async (_, p) => {
          const d = await getDoc(doc(db, 'notes', note.id, 'chunks', chunkId(i, p)));
          if (!d.exists()) throw new Error('Part of this file is missing.');
          return d.data().data.toUint8Array();
        }));
      }
      out.push({ name: f.name, type: f.type, blob: new Blob(parts, { type: f.type }) });
    }
    return out;
  },
  vote: (id, uid, on) => updateDoc(noteRef(id), { upvotes: on ? arrayUnion(uid) : arrayRemove(uid) }),
  report: (id, uid) => updateDoc(noteRef(id), { reports: arrayUnion(uid) }),
  countDownload: (id) => updateDoc(noteRef(id), { downloads: increment(1) }),
  deleteNote: async (note) => {
    await removeFiles(note);
    await deleteDoc(doc(db, 'notes', note.id, 'content', 'main')).catch(() => {});
    await deleteDoc(noteRef(note.id));
  },
};
