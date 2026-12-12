import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';
import { Shield, User, Lock, Mail, Phone, ArrowRight, X, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

export const AuthModal: React.FC = () => {
  const { isAuthModalOpen, closeAuthModal, authModalMode, login, register } = useAuth();
  const { setViewState } = useBooking();

  const [activeTab, setActiveTab] = useState<'user' | 'admin' | 'register'>('user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (authModalMode) {
      setActiveTab(authModalMode);
      setError(null);
      setSuccessMsg(null);
    }
  }, [authModalMode, isAuthModalOpen]);

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const handleQuickFill = (type: 'admin' | 'user') => {
    setError(null);
    if (type === 'admin') {
      setEmail('admin@cinestore.in');
      setPassword('admin123');
    } else {
      setEmail('koushik.hashcode@gmail.com');
      setPassword('user123');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    setTimeout(() => {
      if (activeTab === 'register') {
        if (!fullName.trim()) {
          setError('Please provide your full name.');
          setIsLoading(false);
          return;
        }
        if (!email.trim() || !email.includes('@')) {
          setError('Please enter a valid email address.');
          setIsLoading(false);
          return;
        }
        if (password.length < 4) {
          setError('Password should be at least 4 characters long.');
          setIsLoading(false);
          return;
        }

        const res = register(fullName, email, password, phone);
        setIsLoading(false);
        if (res.success) {
          setSuccessMsg('Account registered successfully! Welcome.');
          setTimeout(() => {
            closeAuthModal();
          }, 600);
        } else {
          setError(res.message || 'Registration failed.');
        }
      } else {
        if (!email.trim()) {
          setError('Please enter your email.');
          setIsLoading(false);
          return;
        }
        if (!password) {
          setError('Please enter your password.');
          setIsLoading(false);
          return;
        }

        const targetRole = activeTab === 'admin' ? 'admin' : 'user';
        const res = login(email, password, targetRole);
        setIsLoading(false);

        if (res.success) {
          setSuccessMsg(`Signed in successfully as ${targetRole.toUpperCase()}!`);
          setTimeout(() => {
            closeAuthModal();
            if (targetRole === 'admin') {
              setViewState({ type: 'admin', initialTab: 'venues' });
            }
          }, 600);
        } else {
          setError(res.message || 'Invalid credentials.');
        }
      }
    }, 400);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto"
      onClick={closeAuthModal}
    >
      <div
        className="w-full max-w-lg rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border-t sm:border border-[var(--border-strong)] shadow-2xl overflow-hidden p-4 xs:p-5 sm:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-8 space-y-5 max-h-[94vh] overflow-y-auto my-0 sm:my-auto relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-3.5 right-3.5 sm:top-5 sm:right-5 p-2 rounded-circle text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
          aria-label="Close sign in dialog"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="space-y-1.5 pr-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-badge bg-[var(--brand-orange)]/15 border border-[var(--brand-orange)]/30 text-[var(--brand-orange)] font-mono text-[10px] font-medium uppercase tracking-[0.08em]">
              {activeTab === 'admin' ? 'Administrative Access' : 'CineStore Security'}
            </span>
            <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)]">Logical Schema RBAC</span>
          </div>
          <h2 className="font-display font-semibold text-xl sm:text-[26px] tracking-[-0.02em] leading-[1.15] text-[var(--text-primary)]">
            {activeTab === 'admin'
              ? 'Admin Control Login'
              : activeTab === 'register'
              ? 'Create CineStore Account'
              : 'User Portal Login'}
          </h2>
          <p className="font-serif-editorial text-[13px] leading-relaxed text-[var(--text-muted)]">
            {activeTab === 'admin'
              ? 'Authorized portal for venue management, seat mapping, hall configuration, and event scheduling.'
              : activeTab === 'register'
              ? 'Join to book cinema seats, unlock concert passes, and save personalized wishlists.'
              : 'Access your reserved tickets, digital passes, and order history.'}
          </p>
        </div>

        {/* Tab Navigation — Zero overflow even on 320px */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-tab bg-[var(--surface-elevated)] border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => {
              setActiveTab('user');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1 py-2.5 px-1.5 sm:px-3 min-h-[42px] rounded-button type-nav text-[11px] sm:text-xs transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'user'
                ? 'bg-[var(--brand-orange)] text-black shadow-md'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <User className="w-3.5 h-3.5 hidden xs:block shrink-0" />
            <span>User</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('admin');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1 py-2.5 px-1.5 sm:px-3 min-h-[42px] rounded-button type-nav text-[11px] sm:text-xs transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'admin'
                ? 'bg-[var(--brand-orange)] text-black shadow-md'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Shield className="w-3.5 h-3.5 hidden xs:block shrink-0" />
            <span>Admin</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setError(null);
            }}
            className={`flex items-center justify-center gap-1 py-2.5 px-1.5 sm:px-3 min-h-[42px] rounded-button type-nav text-[11px] sm:text-xs transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'register'
                ? 'bg-[var(--brand-orange)] text-black shadow-md'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 hidden xs:block shrink-0" />
            <span>Sign Up</span>
          </button>
        </div>

        {/* Quick Demo Pre-fill Banner */}
        {activeTab === 'admin' && (
          <div className="p-3.5 rounded-tab bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-left space-y-0.5 min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-[0.08em] font-medium text-amber-400 flex items-center gap-1">
                <Shield className="w-3 h-3 shrink-0" /> Demo Admin Access
              </span>
              <p className="text-[11px] sm:text-xs font-mono text-[var(--text-secondary)] break-all">
                admin@cinestore.in • pass: admin123
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleQuickFill('admin')}
              className="w-full sm:w-auto px-3.5 py-2 min-h-[38px] rounded-button bg-amber-500 text-black type-button text-[11px] hover:bg-amber-400 transition-colors cursor-pointer shrink-0"
            >
              One-Click Fill
            </button>
          </div>
        )}

        {activeTab === 'user' && (
          <div className="p-3.5 rounded-tab bg-[var(--brand-orange)]/10 border border-[var(--brand-orange)]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="text-left space-y-0.5 min-w-0">
              <span className="text-[10px] font-mono uppercase tracking-[0.08em] font-medium text-[var(--brand-orange)] flex items-center gap-1">
                <User className="w-3 h-3 shrink-0" /> Demo User Access
              </span>
              <p className="text-[11px] sm:text-xs font-mono text-[var(--text-secondary)] break-all">
                koushik.hashcode@gmail.com • pass: user123
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleQuickFill('user')}
              className="w-full sm:w-auto px-3.5 py-2 min-h-[38px] rounded-button bg-[var(--brand-orange)] text-black type-button text-[11px] hover:bg-[var(--brand-orange-hover)] transition-colors cursor-pointer shrink-0"
            >
              One-Click Fill
            </button>
          </div>
        )}

        {/* Error Alert Banner */}
        {error && (
          <div className="p-3.5 rounded-tab bg-red-500/15 border border-red-500/30 flex items-center gap-2.5 text-xs text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Success Alert Banner */}
        {successMsg && (
          <div className="p-3.5 rounded-tab bg-emerald-500/15 border border-emerald-500/30 flex items-center gap-2.5 text-xs text-emerald-400">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Auth Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {activeTab === 'register' && (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[var(--brand-orange)]" /> Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Koushik Hashcode"
                  className="w-full px-4 py-3 min-h-[44px] rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)] transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[var(--brand-orange)]" /> Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-4 py-3 min-h-[44px] rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)] transition-colors"
                />
              </div>
            </>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[var(--brand-orange)]" /> Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={activeTab === 'admin' ? 'admin@cinestore.in' : 'name@example.com'}
              className="w-full px-4 py-3 min-h-[44px] rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)] transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[var(--brand-orange)]" /> Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 min-h-[44px] rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)] transition-colors"
            />
          </div>

          {activeTab === 'admin' && (
            <p className="font-serif-editorial text-xs text-[var(--text-muted)]">
              * Admin login activates role-based access for database models: Venues, Halls, Seats, Events, Shows, and Bookings.
            </p>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 px-4 rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg hover:shadow-[0_0_20px_rgba(255,77,0,0.4)] disabled:opacity-50 min-h-[48px]"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                Authenticating...
              </span>
            ) : (
              <>
                <span>
                  {activeTab === 'admin'
                    ? 'Enter Admin Studio'
                    : activeTab === 'register'
                    ? 'Complete Registration'
                    : 'Sign In to Account'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer switcher note */}
        <div className="pt-2 border-t border-[var(--border-subtle)] text-center text-xs text-[var(--text-muted)]">
          {activeTab === 'register' ? (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setActiveTab('user')}
                className="text-[var(--brand-orange)] font-medium hover:underline cursor-pointer py-1"
              >
                Sign in here
              </button>
            </p>
          ) : activeTab === 'user' ? (
            <p className="flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1">
              <span>Need an account?</span>
              <button
                type="button"
                onClick={() => setActiveTab('register')}
                className="text-[var(--brand-orange)] font-medium hover:underline cursor-pointer py-1"
              >
                Create one now
              </button>
              <span aria-hidden="true">•</span>
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className="text-[var(--text-secondary)] hover:text-[var(--brand-orange)] cursor-pointer py-1"
              >
                Switch to Admin
              </button>
            </p>
          ) : (
            <p>
              Not an administrator?{' '}
              <button
                type="button"
                onClick={() => setActiveTab('user')}
                className="text-[var(--brand-orange)] font-medium hover:underline cursor-pointer py-1"
              >
                Go to User Login
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
