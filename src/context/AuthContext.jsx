import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = loading, null = signed out
  const [profile, setProfile] = useState(undefined); // undefined = loading, null = needs onboarding

  useEffect(() => api.onAuth((u) => setUser(u || null)), []);

  useEffect(() => {
    setProfile(undefined);
    if (!user) return;
    return api.watchUser(user.uid, setProfile);
  }, [user?.uid]);

  return <AuthCtx.Provider value={{ user, profile }}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

// Small hook for any api.watch* subscription.
export function useWatch(subscribe, deps) {
  const [data, setData] = useState(undefined);
  useEffect(() => subscribe(setData), deps);
  return data;
}
