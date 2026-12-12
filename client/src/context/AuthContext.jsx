import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest, clearStoredToken, getStoredToken, setStoredToken } from '../utils/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [providers, setProviders] = useState({
    google: false,
    github: false,
    emailOtp: false,
    smsOtp: false,
    smsProvider: null,
    aiAdvisor: true,
  });

  const fetchProviders = useCallback(async () => {
    try {
      const data = await apiRequest('/auth/providers', { skipAuth: true });
      if (data?.providers) {
        setProviders(data.providers);
        return data.providers;
      }
    } catch {
      // Keep safe defaults if server is starting up
    }
    return null;
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return null;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      clearStoredToken();
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProviders();
    refreshUser();
  }, [fetchProviders, refreshUser]);

  useEffect(() => {
    const onUnauthorized = () => {
      clearStoredToken();
      setUser(null);
    };
    window.addEventListener('spendwise:unauthorized', onUnauthorized);
    return () => window.removeEventListener('spendwise:unauthorized', onUnauthorized);
  }, []);

  const login = async ({ email, password, rememberMe }) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password, rememberMe },
      skipAuth: true,
    });
    setStoredToken(data.token, rememberMe);
    setUser(data.user);
    return data.user;
  };

  const register = async (formData) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: formData,
      skipAuth: true,
    });
    setStoredToken(data.token, true);
    setUser(data.user);
    return data.user;
  };

  const exchangeOAuthCode = useCallback(async (code) => {
    const data = await apiRequest('/auth/oauth/exchange', {
      method: 'POST',
      body: { code },
      skipAuth: true,
    });
    setStoredToken(data.token, true);
    setUser(data.user);
    return data.user;
  }, []);

  const completeOnboarding = async (formData) => {
    const data = await apiRequest('/auth/complete-onboarding', {
      method: 'POST',
      body: formData,
    });
    setUser(data.user);
    return data.user;
  };

  const logout = async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    } finally {
      clearStoredToken();
      setUser(null);
    }
  };

  const updateUserState = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        providers,
        fetchProviders,
        login,
        register,
        exchangeOAuthCode,
        completeOnboarding,
        logout,
        refreshUser,
        updateUserState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
