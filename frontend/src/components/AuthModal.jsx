import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useBooking } from '../context/BookingContext.jsx';
import { Shield, User, Lock, Mail, Phone, ArrowRight, X, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';

export const AuthModal = () => {
  const { isAuthModalOpen, closeAuthModal, authModalMode, login, register } = useAuth();
  const { setViewState } = useBooking();

  const [activeTab, setActiveTab] = useState('user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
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
    const handleKey = (e) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  const handleQuickFill = (type) => {
    setError(null);
    if (type === 'admin') {
      setEmail('admin@cinestore.in');
      setPassword('admin123');
    } else {
      setEmail('koushik.hashcode@gmail.com');
      setPassword('user123');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setIsLoading(true);

    try {
      if (activeTab === 'register') {
        if (!fullName.trim()) {
          setError('Please provide your full name.');
          return;
        }
        if (!email.trim() || !email.includes('@')) {
          setError('Please enter a valid email address.');
          return;
        }
        if (password.length < 4) {
          setError('Password should be at least 4 characters long.');
          return;
        }

        const res = await register(fullName, email, password, phone);
        if (res.success) {
          setSuccessMsg('Account registered successfully! Welcome.');
          setTimeout(() => {
            closeAuthModal();
          }, 500);
        } else {
          setError(res.message || 'Registration failed.');
        }
      } else {
        if (!email.trim()) {
          setError('Please enter your email.');
          return;
        }
        if (!password) {
          setError('Please enter your password.');
          return;
        }

        const targetRole = activeTab === 'admin' ? 'admin' : 'user';
        const res = await login(email, password, targetRole);
        if (res.success) {
          setSuccessMsg(`Signed in successfully as ${targetRole.toUpperCase()}!`);
          setTimeout(() => {
            closeAuthModal();
            if (targetRole === 'admin') {
              setViewState({ type: 'admin', initialTab: 'venues' });
            }
          }, 500);
        } else {
          setError(res.message || 'Invalid credentials.');
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Account authentication"
      className="cine-modal-backdrop"
      onClick={closeAuthModal}
    >
      <div
        className="cine-modal-panel"
        style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAuthModal}
          className="cine-dialog-close"
          style={{ position: 'absolute', top: '1rem', right: '1rem' }}
          aria-label="Close sign in dialog"
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', paddingRight: '2.5rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
            <span className="cine-badge cine-badge-orange">
              {activeTab === 'admin' ? 'Administrative Access' : 'CineStore Security'}
            </span>
            <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)' }}>
              JWT Session RBAC
            </span>
          </div>
          <h2 className="font-display" style={{ fontWeight: 600, fontSize: 'clamp(1.25rem, 3vw, 1.625rem)', color: 'var(--text-primary)' }}>
            {activeTab === 'admin'
              ? 'Admin Control Login'
              : activeTab === 'register'
              ? 'Create CineStore Account'
              : 'User Portal Login'}
          </h2>
          <p className="font-serif-editorial" style={{ fontSize: '13px', lineHeight: 1.5, color: 'var(--text-muted)' }}>
            {activeTab === 'admin'
              ? 'Authorized portal for venue management, seat mapping, hall configuration, and event scheduling.'
              : activeTab === 'register'
              ? 'Join to book cinema seats, unlock concert passes, and save personalized wishlists.'
              : 'Access your reserved tickets, digital passes, and order history.'}
          </p>
        </div>

        <div className="cine-auth-tabs">
          <button
            type="button"
            onClick={() => {
              setActiveTab('user');
              setError(null);
            }}
            className={`cine-auth-tab ${activeTab === 'user' ? 'cine-auth-tab--active' : ''}`}
          >
            <User size={14} />
            <span>User</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('admin');
              setError(null);
            }}
            className={`cine-auth-tab ${activeTab === 'admin' ? 'cine-auth-tab--active' : ''}`}
          >
            <Shield size={14} />
            <span>Admin</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('register');
              setError(null);
            }}
            className={`cine-auth-tab ${activeTab === 'register' ? 'cine-auth-tab--active' : ''}`}
          >
            <Sparkles size={14} />
            <span>Sign Up</span>
          </button>
        </div>

        {activeTab === 'admin' && (
          <div className="cine-alert cine-alert-amber" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ minWidth: 0 }}>
              <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Shield size={12} /> Demo Admin Access
              </span>
              <p className="type-meta" style={{ fontSize: '11px', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                admin@cinestore.in • pass: admin123
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleQuickFill('admin')}
              className="cine-btn cine-btn-amber"
              style={{ minHeight: '36px', padding: '0.375rem 0.75rem', fontSize: '11px' }}
            >
              One-Click Fill
            </button>
          </div>
        )}

        {activeTab === 'user' && (
          <div
            className="cine-alert"
            style={{
              backgroundColor: 'rgba(255,61,0,0.1)',
              border: '1px solid rgba(255,61,0,0.3)',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500, color: 'var(--brand-orange)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <User size={12} /> Demo User Access
              </span>
              <p className="type-meta" style={{ fontSize: '11px', color: 'var(--text-secondary)', wordBreak: 'break-all' }}>
                koushik.hashcode@gmail.com • pass: user123
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleQuickFill('user')}
              className="cine-btn cine-btn-primary"
              style={{ minHeight: '36px', padding: '0.375rem 0.75rem', fontSize: '11px' }}
            >
              One-Click Fill
            </button>
          </div>
        )}

        {error && (
          <div role="alert" className="cine-alert cine-alert-error">
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div role="status" className="cine-alert cine-alert-success">
            <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {activeTab === 'register' && (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <User size={14} style={{ color: 'var(--brand-orange)' }} /> Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Koushik Hashcode"
                  className="cine-input"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Phone size={14} style={{ color: 'var(--brand-orange)' }} /> Phone Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="cine-input"
                />
              </div>
            </>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <Mail size={14} style={{ color: 'var(--brand-orange)' }} /> Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={activeTab === 'admin' ? 'admin@cinestore.in' : 'name@example.com'}
              className="cine-input"
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <Lock size={14} style={{ color: 'var(--brand-orange)' }} /> Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="cine-input"
            />
          </div>

          {activeTab === 'admin' && (
            <p className="font-serif-editorial" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              * Admin login activates role-based access for database models: Venues, Halls, Seats, Events, Shows, and Bookings.
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="cine-btn cine-btn-primary cine-btn-primary-glow"
            style={{ width: '100%', minHeight: '48px', fontSize: '0.875rem' }}
          >
            {isLoading ? (
              <span>Authenticating...</span>
            ) : (
              <>
                <span>
                  {activeTab === 'admin'
                    ? 'Enter Admin Studio'
                    : activeTab === 'register'
                    ? 'Complete Registration'
                    : 'Sign In to Account'}
                </span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <div style={{ paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
          {activeTab === 'register' ? (
            <p>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => setActiveTab('user')}
                style={{ color: 'var(--brand-orange)', fontWeight: 500, cursor: 'pointer' }}
              >
                Sign in here
              </button>
            </p>
          ) : activeTab === 'user' ? (
            <p style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '0.375rem' }}>
              <span>Need an account?</span>
              <button
                type="button"
                onClick={() => setActiveTab('register')}
                style={{ color: 'var(--brand-orange)', fontWeight: 500, cursor: 'pointer' }}
              >
                Create one now
              </button>
              <span aria-hidden="true">•</span>
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                style={{ color: 'var(--text-secondary)', cursor: 'pointer' }}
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
                style={{ color: 'var(--brand-orange)', fontWeight: 500, cursor: 'pointer' }}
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
