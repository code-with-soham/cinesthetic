import { GoogleSignIn } from './GoogleSignIn.jsx';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useBooking } from '../context/BookingContext.jsx';
import { Shield, User, Lock, Mail, Phone, ArrowRight, X, Sparkles, AlertCircle } from 'lucide-react';

export const AuthModal = () => {
  const { isAuthModalOpen, closeAuthModal, authModalMode, authenticate } = useAuth();
  const { setViewState } = useBooking();

  const [activeTab, setActiveTab] = useState('user');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState(null);
  const [challenge, setChallenge] = useState(null);
  const [code, setCode] = useState('');
  const [retryIn, setRetryIn] = useState(0);
  useEffect(() => {
    if (retryIn <= 0) return;
    const tick = setTimeout(() => setRetryIn(retryIn - 1), 1000);
    return () => clearTimeout(tick);
  }, [retryIn]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (authModalMode) {
      setActiveTab(authModalMode);
      setEmail('');
      setPassword('');
      setError(null);
      setChallenge(null);
      setCode('');
      setFullName('');
      setPhone('');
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
  if (import.meta.env.CATALOG_PREVIEW) {
    return <div className="cine-modal-backdrop" onClick={closeAuthModal}>
      <div className="cine-modal-panel" role="dialog" aria-modal="true" aria-label="Catalogue preview"
        onClick={e => e.stopPropagation()} style={{ display: 'grid', gap: '1rem' }}>
        <h2>Catalogue preview</h2>
        <p>Explore films, trailers and events. Sign-in, saved lists and bookings are unavailable in this preview.</p>
        <button type="button" className="cine-btn cine-btn-primary" onClick={closeAuthModal}>Continue browsing</button>
      </div>
    </div>;
  }

  const submit = async (action, payload) => {
    if (isLoading) return;
    setError(null);
    setIsLoading(true);
    try {
      const result = await authenticate(action, payload);
      if (result.otpRequired) {
        setChallenge(result);
        setRetryIn(60);
        setCode('');
        setPassword('');
      } else if (result.user?.role === 'admin') {
        setViewState({ type: 'admin', initialTab: 'venues' });
      }
    } catch (err) {
      if (action === 'login' && activeTab === 'user' && err.status === 401) {
        setError("Email or password didn't match. If you joined with Google, use Continue with Google. New here? Choose Sign Up first.");
      } else {
        setError(err.message || 'Sign-in failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = e => {
    e.preventDefault();
    if (challenge) return submit('verify-otp', { challengeId: challenge.challengeId, code });
    if (activeTab === 'register') return submit('register', { email, password, fullName, phone });
    return submit('login', { email, password, expectedRole: activeTab });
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
              {activeTab === 'admin' ? 'Administrative Access' : 'CINESTHETIC'}
            </span>

          </div>
          <h2 className="font-display" style={{ fontWeight: 600, fontSize: 'clamp(1.25rem, 3vw, 1.625rem)', color: 'var(--text-primary)' }}>
            {challenge ? 'Check your inbox' : activeTab === 'admin'
              ? 'Admin sign-in'
              : activeTab === 'register'
              ? 'Create your account'
              : 'Sign in to CINESTHETIC'}
          </h2>
          <p className="font-serif-editorial" style={{ fontSize: '13px', lineHeight: 1.5, color: 'var(--text-muted)' }}>
            {challenge ? 'Enter the newest six-digit code for ' + challenge.email + '. It expires in five minutes.' : activeTab === 'admin'
              ? 'Authorized portal for venue management, seat mapping, hall configuration, and event scheduling.'
              : activeTab === 'register'
              ? 'Join to book cinema seats, unlock concert passes, and save personalized wishlists.'
              : 'Enter your password, then verify the code we send to your email.'}
          </p>
        </div>

        {!challenge && <div className="cine-auth-tabs">
          <button
            type="button"
            onClick={() => {
              setActiveTab('user');
              setPassword('');
              setEmail('');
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
              setPassword('');
              setEmail('');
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
              setPassword('');
              setEmail('');
              setError(null);
            }}
            className={`cine-auth-tab ${activeTab === 'register' ? 'cine-auth-tab--active' : ''}`}
          >
            <Sparkles size={14} />
            <span>Sign Up</span>
          </button>
        </div>}

        {error && (
          <div role="alert" className="cine-alert cine-alert-error">
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {challenge ? <>
            <div style={{ background: 'var(--surface-elevated)', borderRadius: 12, padding: '12px 14px', fontSize: 13, lineHeight: 1.55 }}>
              <strong>Can't find the email?</strong> Check Spam or Junk for “Your CINESTHETIC verification code”.
              {' '}Mark it as not spam. Requesting another code replaces the previous one.
              {/@(gmail|googlemail)\.com$/i.test(challenge.email) && (
                <a href={'https://mail.google.com/mail/#search/' + encodeURIComponent('in:anywhere subject:"Your CINESTHETIC verification code"')}
                  target="_blank" rel="noopener noreferrer" style={{ display: 'block', color: 'var(--text-primary)', textDecoration: 'underline', marginTop: 6 }}>
                  Search Gmail including Spam
                </a>
              )}
            </div>
            <input key={challenge.challengeId} aria-label="Email verification code" className="cine-input" inputMode="numeric"
              autoComplete="one-time-code" placeholder="Six-digit code" maxLength={6}
              autoFocus required pattern="[0-9]{6}" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
            <button className="cine-btn cine-btn-primary" disabled={isLoading || code.length !== 6}>Verify and sign in</button>
            <button type="button" className="cine-btn cine-btn-secondary" disabled={isLoading || retryIn > 0}
              onClick={() => submit('resend-otp', { challengeId: challenge.challengeId })}>
              {retryIn ? 'Resend in ' + retryIn + 's' : 'Resend code'}
            </button>
            <button type="button" disabled={isLoading} style={{ color: 'var(--text-secondary)' }}
              onClick={() => { setChallenge(null); setError(null); setCode(''); }}>Start again</button>
          </> : <>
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
                  placeholder="e.g. Soham"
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
                  placeholder="7557804027"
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
              placeholder={activeTab === 'admin' ? 'admin@cinestore.in' : 'soham84@gmail.com'}
              className="cine-input"
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
            <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <Lock size={14} style={{ color: 'var(--brand-orange)' }} /> Password
            </label>
            <input
              type="password"
              autoComplete={activeTab === 'register' ? 'new-password' : 'current-password'}
              minLength={activeTab === 'register' ? 8 : 1}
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
                    ? 'Send verification code'
                    : 'Sign in with email'}
                </span>
                <ArrowRight size={16} />
              </>
            )}
          </button>
          </>}
        </form>
        {!challenge && activeTab !== 'admin' && <GoogleSignIn onCredential={credential => submit('google', { credential })} />}

      </div>
    </div>
  );
};
