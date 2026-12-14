import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const Ctx = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const muat = useCallback(async () => {
    try { const r = await api.get('/auth/saya'); setUser(r.user); return r.user; } catch { setUser(null); return null; }
  }, []);
  useEffect(() => { muat(); }, [muat]);
  const keluar = async () => { await api.post('/auth/keluar').catch(() => {}); setUser(null); };
  return <Ctx.Provider value={{ user, setUser, muat, keluar }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);
export const beranda = (u) => !u ? '/' : u.kind === 'customer' ? '/beranda' : u.role === 'ADMIN' ? '/admin' : '/cs';
