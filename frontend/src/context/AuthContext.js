import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api, setToken } from '../api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

const TOKEN_KEY = 'cgl.token';
const USER_KEY = 'cgl.user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on launch.
  useEffect(() => {
    (async () => {
      try {
        const t = await AsyncStorage.getItem(TOKEN_KEY);
        const u = await AsyncStorage.getItem(USER_KEY);
        if (t) {
          setToken(t);
          setUser(u ? JSON.parse(u) : null);
          // Validate / refresh in background.
          try { const { user } = await api.me(); persistUser(user); } catch (_) {}
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const persistUser = async (u) => {
    setUser(u);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(u));
  };

  const finish = async ({ token, user }) => {
    setToken(token);
    await AsyncStorage.setItem(TOKEN_KEY, token);
    await persistUser(user);
    return user;
  };

  const login = async (email, password) => finish(await api.login(email, password));
  const signup = async (name, email, password) => finish(await api.signup(name, email, password));
  const google = async (idToken) => finish(await api.google(idToken));

  const refresh = useCallback(async () => {
    try { const { user } = await api.me(); await persistUser(user); } catch (_) {}
  }, []);

  const subscribe = async (planId) => {
    const { user } = await api.subscribe(planId);
    await persistUser(user);
    return user;
  };

  const logout = async () => {
    setToken(null);
    setUser(null);
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, google, logout, refresh, subscribe }}>
      {children}
    </AuthContext.Provider>
  );
}
