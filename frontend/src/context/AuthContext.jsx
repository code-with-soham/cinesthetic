import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService.js';
import { adminService } from '../services/adminService.js';

const AuthContext = createContext(undefined);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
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

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const user = await authService.getCurrentUser();
        if (mounted && user) {
          setCurrentUser(user);
          if (user.role === 'admin') {
            await refreshUsers();
          }
        }
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [refreshUsers]);

  const ensureAdminSession = useCallback(async () => {
    if (!currentUser || currentUser.role !== 'admin') return null;
    return authService.getStoredToken();
  }, [currentUser]);

  const openAuthModal = (mode = 'user') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const login = async (email, password, expectedRole) => {
    try {
      const { user } = await authService.login(email, password);
      if (expectedRole === 'admin' && user.role !== 'admin') {
        await authService.logout();
        return {
          success: false,
          message: 'This account does not have administrator privileges.',
        };
      }
      setCurrentUser(user);
      setIsAuthModalOpen(false);
      if (user.role === 'admin') {
        await refreshUsers();
      }
      return { success: true, user };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'Invalid credentials. Please try again.',
      };
    }
  };

  const register = async (fullName, email, password, phone) => {
    try {
      const { user } = await authService.register({ fullName, email, password, phone });
      setCurrentUser(user);
      setIsAuthModalOpen(false);
      return { success: true, user };
    } catch (err) {
      return {
        success: false,
        message: err?.message || 'Registration failed.',
      };
    }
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
        isAuthenticated,
        isAdmin,
        adminSessionToken,
        ensureAdminSession,
        isAuthModalOpen,
        authModalMode,
        openAuthModal,
        closeAuthModal,
        login,
        register,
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
