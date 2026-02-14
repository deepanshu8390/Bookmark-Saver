import { createContext, useContext, useState, useEffect } from 'react';
import { user as userApi } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [bookmarkCount, setBookmarkCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  useEffect(() => {
    if (!token) {
      setUser(null);
      setBookmarkCount(0);
      setLoading(false);
      return;
    }
    userApi.profile()
      .then(({ user: u, bookmarkCount: c }) => {
        setUser(u);
        setBookmarkCount(c);
      })
      .catch(() => {
        localStorage.removeItem('token');
        setUser(null);
        setBookmarkCount(0);
      })
      .finally(() => setLoading(false));
  }, [token]);

  const login = (token, userData) => {
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setBookmarkCount(0);
  };

  const refreshProfile = () => {
    if (!token) return;
    userApi.profile().then(({ user: u, bookmarkCount: c }) => {
      setUser(u);
      setBookmarkCount(c);
    }).catch(() => {});
  };

  return (
    <AuthContext.Provider value={{ user, bookmarkCount, setBookmarkCount, loading, login, logout, refreshProfile, isLoggedIn: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
