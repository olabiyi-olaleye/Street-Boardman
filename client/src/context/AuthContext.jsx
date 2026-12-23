import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [boardmanProfile, setBoardmanProfile] = useState(null);
  const [consentRequired, setConsentRequired] = useState(false);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api.get('/users/me');
      setUser(data.user);
      setBoardmanProfile(data.boardmanProfile);
      setConsentRequired(Boolean(data.consentRequired));
    } catch {
      setUser(null);
      setBoardmanProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = async () => {
    await api.post('/auth/logout');
    setUser(null);
    setBoardmanProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, boardmanProfile, consentRequired, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
