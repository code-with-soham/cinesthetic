import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService.js';
import { SESSION_KEY } from '../services/apiClient.js';
import { adminService } from '../services/adminService.js';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState(false);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState('user');
  const [allUsers, setAllUsers] = useState([]);

  const refreshUsers = useCallback(async () => {
    try {
      const users = await adminService.getAllUsers();
      setAllUsers(users);
    } catch {
      setAllUsers([]);
    }
  }, []);

  const retrySession = useCallback(() => {
    setAuthLoading(true);
    setAuthError(false);
    setRestoreAttempt(value => value + 1);
  }, []);

  useEffect(() => {
    const reset = () => {
      setCurrentUser(null);
      setAllUsers([]);
      setAuthError(false);
    };
    const syncLogin = event => {
      if (event.key === SESSION_KEY || event.key === null) {
        reset();
        window.location.reload();
      }
    };
    window.addEventListener('storage', syncLogin);
    window.addEventListener('cinesthetic-session-ended', reset);
    return () => {
      window.removeEventListener('storage', syncLogin);
      window.removeEventListener('cinesthetic-session-ended', reset);
    };
  }, []);

  useEffect(() => {
    if (!authError) return;
    window.addEventListener('online', retrySession);
    return () => window.removeEventListener('online', retrySession);
  }, [authError, retrySession]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        if (import.meta.env.CATALOG_PREVIEW) return;
        const user = await authService.getCurrentUser();
        if (mounted && user) {
          setCurrentUser(user);
          if (user.role === 'admin') {
            await refreshUsers();
          }
        }
      } catch {
        if (mounted) setAuthError(true);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshUsers, restoreAttempt]);

  const ensureAdminSession = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin') return null;
    return authService.getStoredToken();
  }, [currentUser]);

  const openAuthModal = (mode = 'user') => {
    if (authLoading) return;
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const authenticate = async (action, body) => {
    const result = await authService.authenticate(action, body);
    if (result.user) {
      setAuthError(false);
      setCurrentUser(result.user);
      setIsAuthModalOpen(false);
      if (result.user.role === 'admin') await refreshUsers();
    }
    return result;
  };

  const logout = async () => {
    await authService.logout();
    setCurrentUser(null);
    setAllUsers([]);
  };

  const isAuthenticated = Boolean(currentUser);
  const isAdmin = currentUser?.role === 'admin';
  const adminSessionToken = isAdmin ? authService.getStoredToken() : null;

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        authLoading,
        authError,
        retrySession,
        isAuthenticated,
        isAdmin,
        adminSessionToken,
        ensureAdminSession,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        authenticate,
        logout,
        allUsers,
        refreshUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
