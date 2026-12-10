import React, { createContext, useCallback, useEffect, useState } from 'react';
import { ensureCsrfCookie } from '../services/apiClient.js';
import { authApi } from '../services/endpoints.js';
import { tokenStorage } from '../services/tokenStorage.js';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    try {
      await ensureCsrfCookie();
      const data = await authApi.session();
      if (data.accessToken || data.refreshToken || data.csrfToken) {
        tokenStorage.setTokens(data);
      }
      setUser(data.user || null);
      return data.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const register = async (payload) => {
    await ensureCsrfCookie();
    const data = await authApi.register(payload);
    if (data.accessToken || data.refreshToken || data.csrfToken) {
      tokenStorage.setTokens(data);
    }
    setUser(data.user);
    return data;
  };

  const login = async (payload) => {
    await ensureCsrfCookie();
    const data = await authApi.login(payload);
    if (data.accessToken || data.refreshToken || data.csrfToken) {
      tokenStorage.setTokens(data);
    }
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      tokenStorage.clearAll();
      setUser(null);
    }
  };

  const updateProfile = async (payload) => {
    const data = await authApi.updateProfile(payload);
    setUser(data.user);
    return data.user;
  };

  const updatePreferences = async (payload) => {
    const data = await authApi.updatePreferences(payload);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        refreshMe,
        register,
        login,
        logout,
        updateProfile,
        updatePreferences,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
