// src/components/AuthProvider.jsx
import React, { createContext, useState, useEffect } from 'react';
import API from '../api';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Validate stored HttpOnly JWT on mount
  useEffect(() => {
    if (import.meta.env.DEV) {
      console.log('[Auth] bootstrapping session: GET /api/auth/me (page origin:', window.location.origin, ')');
    }
    API.get('/api/auth/me')
      .then((res) => {
        if (import.meta.env.DEV) {
          console.log('[Auth] session OK:', res.data?.email ?? res.data);
        }
        setUser(res.data);
      })
      .catch((e) => {
        console.warn(
          '[Auth] /api/auth/me failed (not logged in or API unreachable):',
          e.response?.status,
          e.response?.data ?? e.message
        );
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const { data } = await API.post('/api/auth/login', { email, password });
    if (import.meta.env.DEV) console.log('[Auth] login OK:', data.user?.email);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await API.post('/api/auth/register', payload);
    if (import.meta.env.DEV) console.log('[Auth] register OK:', data.user?.email);
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await API.post('/api/auth/logout');
    } catch (e) {
      console.warn('[Auth] logout request failed:', e.response?.data ?? e.message);
    }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};
