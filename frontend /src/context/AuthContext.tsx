import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { DbUser } from '../types/schema';
import { schemaDb } from '../data/schemaStore';
import { metadataClient } from '../services/metadataClient';

interface AuthContextType {
  currentUser: DbUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  adminSessionToken: string | null;
  ensureAdminSession: () => Promise<string | null>;
  isAuthModalOpen: boolean;
  authModalMode: 'user' | 'admin' | 'register';
  openAuthModal: (mode?: 'user' | 'admin' | 'register') => void;
  closeAuthModal: () => void;
  login: (email: string, password: string, role?: 'user' | 'admin') => { success: boolean; message?: string };
  register: (fullName: string, email: string, password: string, phone: string) => { success: boolean; message?: string };
  logout: () => void;
  switchUser: (user: DbUser) => void;
  allUsers: DbUser[];
  refreshUsers: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<DbUser | null>(() => schemaDb.getActiveUser());
  const [adminSessionToken, setAdminSessionToken] = useState<string | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'user' | 'admin' | 'register'>('user');
  const [allUsers, setAllUsers] = useState<DbUser[]>(() => schemaDb.getAllUsers());

  const ensureAdminSession = useCallback(async (): Promise<string | null> => {
    const active = schemaDb.getActiveUser();
    if (!active || active.role !== 'admin') {
      setAdminSessionToken(null);
      return null;
    }
    if (adminSessionToken) return adminSessionToken;
    const token = await metadataClient.createAdminSession(active.email, active.passwordHash);
    if (token) {
      setAdminSessionToken(token);
    }
    return token;
  }, [adminSessionToken]);

  useEffect(() => {
    const active = schemaDb.getActiveUser();
    setCurrentUser(active);
    setAllUsers(schemaDb.getAllUsers());
    if (active?.role === 'admin') {
      void metadataClient
        .createAdminSession(active.email, active.passwordHash)
        .then((tok) => {
          if (tok) setAdminSessionToken(tok);
        });
    }
  }, []);

  const openAuthModal = (mode: 'user' | 'admin' | 'register' = 'user') => {
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const closeAuthModal = () => {
    setIsAuthModalOpen(false);
  };

  const login = (email: string, password: string, role?: 'user' | 'admin') => {
    const res = schemaDb.login(email, password, role);
    if (res.success && res.user) {
      setCurrentUser(res.user);
      setIsAuthModalOpen(false);
      if (res.user.role === 'admin') {
        void metadataClient.createAdminSession(email, password).then((tok) => {
          setAdminSessionToken(tok);
        });
      } else {
        setAdminSessionToken(null);
      }
      return { success: true };
    }
    return { success: false, message: res.message || 'Login failed.' };
  };

  const register = (fullName: string, email: string, password: string, phone: string) => {
    // Public self-registration always assigns least-privilege standard 'user' role
    const res = schemaDb.register(fullName, email, password, phone, 'user');
    if (res.success && res.user) {
      setCurrentUser(res.user);
      setAllUsers(schemaDb.getAllUsers());
      setIsAuthModalOpen(false);
      setAdminSessionToken(null);
      return { success: true };
    }
    return { success: false, message: res.message || 'Registration failed.' };
  };

  const logout = () => {
    const tokenToRevoke = adminSessionToken;
    schemaDb.logout();
    setCurrentUser(null);
    setAdminSessionToken(null);
    if (tokenToRevoke) {
      void metadataClient.revokeAdminSession(tokenToRevoke);
    }
  };

  const switchUser = (user: DbUser) => {
    schemaDb.switchUser(user);
    setCurrentUser(user);
    if (user.role === 'admin') {
      void metadataClient.createAdminSession(user.email, user.passwordHash).then((tok) => {
        setAdminSessionToken(tok);
      });
    } else {
      setAdminSessionToken(null);
    }
  };

  const refreshUsers = () => {
    setAllUsers(schemaDb.getAllUsers());
  };

  const isAuthenticated = !!currentUser;
  const isAdmin = currentUser?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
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
        switchUser,
        allUsers,
        refreshUsers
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
