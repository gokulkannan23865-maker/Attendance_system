import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';
import toast from 'react-hot-toast';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showWelcomeSplash, setShowWelcomeSplash] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      const savedAdmin = localStorage.getItem('admin');

      if (token && savedAdmin) {
        try {
          setAdmin(JSON.parse(savedAdmin));
          // Verify with backend
          const res = await api.get('/auth/me');
          if (res.data.success) {
            setAdmin(res.data.admin);
            localStorage.setItem('admin', JSON.stringify(res.data.admin));
          }
        } catch (err) {
          console.error('Session expired or invalid:', err);
          logout();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  const login = async (email, password) => {
    try {
      const res = await api.post('/auth/login', { email, password });
      if (res.data.success) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('admin', JSON.stringify(res.data.admin));
        setAdmin(res.data.admin);
        setShowWelcomeSplash(true);
        setTimeout(() => {
          setShowWelcomeSplash(false);
        }, 1450);
        toast.success(`Welcome back, ${res.data.admin.name}!`);
        return { success: true };
      }
    } catch (err) {
      let msg = err.response?.data?.message;
      if (!msg) {
        if (!err.response || err.code === 'ERR_NETWORK' || err.message === 'Network Error') {
          msg = 'Cannot connect to backend server. Please ensure backend is running on port 5000.';
        } else {
          msg = 'Invalid email or password.';
        }
      }
      toast.error(msg);
      return { success: false, error: msg };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('admin');
    setAdmin(null);
    toast.success('Logged out successfully.');
  };

  return (
    <AuthContext.Provider value={{ admin, isAuthenticated: !!admin, loading, showWelcomeSplash, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
