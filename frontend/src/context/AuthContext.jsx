// context/AuthContext.jsx
// Remembers who is logged in, so every page can ask "who is the user?"

import { createContext, useContext, useEffect, useState } from 'react';
import { api, getToken, setToken, clearToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // When the app first opens, check whether a saved login is still valid
  useEffect(() => {
    async function checkSession() {
      if (!getToken()) {
        setLoading(false);
        return;
      }
      try {
        const res = await api('/auth/me');
        setUser(res.data);
      } catch {
        clearToken();
      } finally {
        setLoading(false);
      }
    }
    checkSession();
  }, []);

  async function login(email, password) {
    const res = await api('/auth/login', { method: 'POST', body: { email, password } });
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  function logout() {
    clearToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
