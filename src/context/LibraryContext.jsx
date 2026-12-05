// One shared live subscription to the library.
import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { aiAvailable } from '../lib/ai.js';
import { REPORT_LIMIT } from '../lib/constants.js';

const Ctx = createContext(null);

export function LibraryProvider({ uid, children }) {
  const [all, setAll] = useState(undefined);
  const [error, setError] = useState(null);
  const [ai, setAi] = useState(false);
  useEffect(() => api.watchNotes((l, e) => { setAll(l); setError(e || null); }), [uid]);
  useEffect(() => {
    const check = () => aiAvailable().then(setAi);
    check(); addEventListener('notevault-ai', check);
    return () => removeEventListener('notevault-ai', check);
  }, []);
  const notes = all?.filter((n) => (n.reports?.length || 0) < REPORT_LIMIT || n.authorId === uid);
  return <Ctx.Provider value={{ notes, error, ai }}>{children}</Ctx.Provider>;
}

export const useLibrary = () => useContext(Ctx);
