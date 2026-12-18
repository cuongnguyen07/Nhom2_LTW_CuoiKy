import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../services/api';
import { clearAuthToken, getAuthToken, setAuthToken } from '../utils/authStorage';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getAuthToken() || null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));

  const logout = useCallback(() => {
    clearAuthToken();
    setToken(null);
    setUser(null);
  }, []);

  const fetchMe = useCallback(async () => {
    const storedToken = getAuthToken();
    if (!storedToken) {
      setLoading(false);
      return;
    }

    if (!sessionStorage.getItem('token')) {
      sessionStorage.setItem('token', storedToken);
    }

    try {
      const { data } = await api.get('/auth/me');
      setToken(storedToken);
      setUser(data.user);
    } catch {
      logout();
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    setAuthToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setAuthToken(data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const updateProfile = async (payload) => {
    const { data } = await api.put('/auth/profile', payload);
    setUser(data.user);
    return data;
  };

  const changePassword = async (payload) => {
    const { data } = await api.put('/auth/change-password', payload);
    return data;
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    isLandlord: user?.role === 'landlord',
    isTenant: user?.role === 'tenant',
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    refreshUser: fetchMe,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  }
  return ctx;
};
