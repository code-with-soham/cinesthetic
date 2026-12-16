import { useState, useEffect } from 'react';
import { useBooking } from '../context/BookingContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import {
  Ticket,
  Heart,
  Tag,
  Settings,
  QrCode,
  ArrowLeft,
  Sparkles,
  Shield,
  LogOut,
  Key,
  Calendar,
  Sun,
  Moon,
  LogIn,
  XCircle,
} from 'lucide-react';
import { RatingBadge } from './Rating/index.js';
import { computeCommunitySummary } from '../utils/ratings.js';

import { bookingService } from '../services/bookingService.js';
import { AccountSettings } from './AccountSettings.jsx';

import { GroupList } from './GroupLinks.jsx';

export const ProfileView = ({ initialTab = 'tickets' }) => {
  const { myTickets, savedItemIds, movies, events, setViewState, getItemReviews, refreshMyBookings, cancelUserBooking } = useBooking();
  const { currentUser, isAuthenticated, isAdmin, logout, openAuthModal, authLoading, authError, retrySession } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (activeTab === 'tickets' && isAuthenticated) void refreshMyBookings();
  }, [activeTab, isAuthenticated, refreshMyBookings]);

  if (authLoading || authError) {
    return (
      <div className="cine-detail-page cine-container" role="status">
        {authLoading ? 'Restoring session…' : (
          <button className="cine-btn cine-btn-primary" onClick={retrySession}>Retry session</button>
        )}
      </div>
    );
  }

  const savedMovies = movies.filter((m) => savedItemIds.includes(m.id));
  const savedEvents = events.filter((e) => savedItemIds.includes(e.id));

  const initials = currentUser?.fullName
    ? currentUser.fullName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'GU';

  const handleCancelTicket = async (e, tkt) => {
    e.stopPropagation();
    const bookingId = tkt._id || tkt.ticketId;
    if (!bookingId) return;
    setCancelError(null);
    setCancellingId(bookingId);
    try {
      await cancelUserBooking(bookingId);
    } catch (err) {
      setCancelError(err?.message || 'Unable to cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="cine-detail-page" style={{ paddingBottom: '6rem' }}>
      <div className="cine-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
        <button
          type="button"
          onClick={() => setViewState({ type: 'home' })}
          className="cine-back-link"
        >
          <ArrowLeft size={16} />
          <span>Back to Catalogue</span>
        </button>

        {/* User Header Banner */}
        <div
          className="cine-card"
          style={{
            padding: '1.5rem 1.75rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.25rem',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '1.125rem', minWidth: 0 }}>
            <div
              className="font-display"
              style={{
                width: '72px',
                height: '72px',
                borderRadius: 'var(--radius-circle)',
                backgroundColor: 'var(--brand-orange)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 600,
                color: '#000000',
                fontSize: '1.375rem',
                boxShadow: '0 0 20px rgba(255,77,0,0.4)',
                flexShrink: 0,
              }}
            >
              {initials}
            </div>

            <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h1 className="font-display" style={{ fontWeight: 600, fontSize: '1.375rem', color: 'var(--text-primary)' }}>
                  {currentUser?.fullName || 'Guest Viewer'}
                </h1>
                <span className={`cine-badge ${isAdmin ? 'cine-badge-amber' : isAuthenticated ? 'cine-badge-orange' : 'cine-badge-muted'}`}>
                  {isAdmin ? 'Administrator Privileges' : isAuthenticated ? 'Verified Member' : 'Guest Session'}
                </span>
              </div>
              <p className="type-meta" style={{ fontSize: '12px', color: 'var(--text-muted)', wordBreak: 'break-all' }}>
                {isAuthenticated
                  ? `${currentUser.email}${currentUser.phone ? ` • ${currentUser.phone}` : ''}`
                  : 'Sign in to sync bookings, tickets, and verified reviews across devices.'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.625rem' }}>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setViewState({ type: 'admin', initialTab: 'venues' })}
                className="cine-btn cine-btn-amber"
                style={{ minHeight: '42px' }}
              >
                <Shield size={16} />
                <span>Admin Studio</span>
              </button>
            )}

            {isAuthenticated ? (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('user')}
                  className="cine-btn cine-btn-secondary"
                  style={{ minHeight: '42px' }}
                  title="Switch Account"
                >
                  <Key size={14} style={{ color: 'var(--brand-orange)' }} />
                  <span>Switch User</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setViewState({ type: 'home' });
                  }}
                  className="cine-btn cine-btn-danger"
                  style={{ minHeight: '42px' }}
                  title="Sign Out"
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('user')}
                className="cine-btn cine-btn-primary"
                style={{ minHeight: '42px' }}
              >
                <LogIn size={16} />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>

        {/* Profile Tabs */}
        <div role="tablist" aria-label="Profile sections" className="cine-admin-tabs no-scrollbar">
          {[
            { id: 'tickets', label: 'My Tickets & Passes', count: myTickets.length, icon: <Ticket size={16} /> },
            { id: 'saved', label: 'Saved Wishlist', count: savedMovies.length + savedEvents.length, icon: <Heart size={16} /> },
            { id: 'offers', label: 'Offers & Coupons', count: 2, icon: <Tag size={16} /> },
            { id: 'settings', label: 'Preferences', icon: <Settings size={16} /> },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`cine-btn ${activeTab === tab.id ? 'cine-btn-primary' : 'cine-btn-secondary'}`}
              style={{ minHeight: '42px', flexShrink: 0 }}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className="type-meta"
                  style={{
                    padding: '1px 6px',
                    borderRadius: '999px',
                    fontSize: '10px',
                    fontWeight: 600,
                    backgroundColor: activeTab === tab.id ? '#000000' : 'var(--bg-primary)',
                    color: activeTab === tab.id ? '#ffffff' : 'var(--brand-orange)',
                  }}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {cancelError && (
          <div role="alert" className="cine-alert cine-alert-error">
            <span>{cancelError}</span>
          </div>
        )}

        {/* Tab 1: My Digital Tickets */}
        {activeTab === 'tickets' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {isAuthenticated && currentUser?.role==='user' && <GroupList key={currentUser.id}/>}
            {!isAuthenticated && myTickets.length === 0 ? (
              <div className="cine-empty-box" style={{ paddingBlock: '3.5rem' }}>
                <Ticket size={48} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>
                  Sign in to View Your Digital Passes
                </h3>
                <p className="font-serif-editorial" style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  Your booked cinema tickets and concert passes are stored securely in your account.
                </p>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                  <button
                    type="button"
                    onClick={() => openAuthModal('user')}
                    className="cine-btn cine-btn-primary"
                    style={{ minHeight: '44px' }}
                  >
                    <LogIn size={16} />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewState({ type: 'home' })}
                    className="cine-btn cine-btn-secondary"
                    style={{ minHeight: '44px' }}
                  >
                    Explore Catalogue
                  </button>
                </div>
              </div>
            ) : myTickets.length === 0 ? (
              <div className="cine-empty-box" style={{ paddingBlock: '3.5rem' }}>
                <Ticket size={48} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>
                  No Tickets Found
                </h3>
                <p className="font-serif-editorial" style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                  Book your next movie or live concert experience now
                </p>
                <button
                  type="button"
                  onClick={() => setViewState({ type: 'home' })}
                  className="cine-btn cine-btn-primary"
                  style={{ minHeight: '44px' }}
                >
                  Explore Catalogue
                </button>
              </div>
            ) : (
              <div className="cine-review-grid">
                {myTickets.map((tkt) => {
                  const idKey = tkt._id || tkt.ticketId;
                  const isCancelled = (tkt.status || '').toUpperCase() === 'CANCELLED';
                  return (
                    <div
                      key={tkt.ticketId}
                      onClick={() => tkt.status === 'confirmed' && setViewState({ type: 'ticket-success', ticket: tkt })}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (tkt.status === 'confirmed' && e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault();
                          setViewState({ type: 'ticket-success', ticket: tkt });
                        }
                      }}
                      className="cine-card"
                      style={{
                        padding: '1.25rem',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '1rem',
                        opacity: isCancelled ? 0.72 : 1,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1rem' }}>
                        <img
                          src={tkt.poster}
                          alt={tkt.title}
                          loading="lazy"
                          decoding="async"
                          style={{ width: '64px', height: '96px', objectFit: 'cover', borderRadius: 'var(--radius-button)', flexShrink: 0 }}
                        />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: 0, flex: 1 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                            <span className="cine-badge cine-badge-orange">{tkt.format || 'IMAX'}</span>
                            {tkt.status && (
                              <span className={`cine-badge ${isCancelled ? 'cine-badge-red' : 'cine-badge-emerald'}`}>
                                {tkt.status}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '1rem', color: 'var(--text-primary)' }}>
                            {tkt.title}
                          </h3>
                          <p className="cine-truncate" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                            {tkt.venue}
                          </p>
                          <p className="type-meta" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                            {tkt.date} @ {tkt.time}
                          </p>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.75rem',
                          flexWrap: 'wrap',
                          borderTop: '1px solid var(--border-subtle)',
                          paddingTop: '0.875rem',
                          fontSize: '12px',
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', display: 'block' }}>
                            Seats
                          </span>
                          <span className="type-meta" style={{ fontWeight: 500, color: 'var(--brand-orange)' }}>
                            {(tkt.seats || []).join(', ')}
                          </span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0 }}>
                          {!isCancelled && !(tkt.groupId && tkt.status==='pending') && (
                            <button
                              type="button"
                              onClick={(e) => handleCancelTicket(e, tkt)}
                              disabled={cancellingId === idKey}
                              className="cine-btn cine-btn-danger"
                              style={{ minHeight: '34px', padding: '0.25rem 0.625rem', fontSize: '11px' }}
                            >
                              <XCircle size={14} />
                              <span>{cancellingId === idKey ? 'Cancelling...' : 'Cancel'}</span>
                            </button>
                          )}
                          {tkt.status === 'confirmed' && <span><QrCode size={16} /> View Pass →</span>}
                          {tkt.status === 'pending' && tkt.hasOrder && (
                            <button className="cine-btn cine-btn-secondary" onClick={async (e) => {
                              e.stopPropagation();
                              setCancelError(null);
                              try {
                                await bookingService.syncPayment(idKey);
                              } catch (err) {
                                setCancelError(err.message);
                              } finally {
                                await refreshMyBookings();
                              }
                            }}>Check payment</button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Saved Wishlist */}
        {activeTab === 'saved' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
            {savedMovies.length === 0 && savedEvents.length === 0 ? (
              <div className="cine-empty-box" style={{ paddingBlock: '3.5rem' }}>
                <Heart size={40} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                <p className="font-serif-editorial" style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
                  Your wishlist is empty
                </p>
              </div>
            ) : (
              <>
                {savedMovies.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <h3 className="cine-section-eyebrow">Saved Films ({savedMovies.length})</h3>
                    <div className="cine-related-grid">
                      {savedMovies.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setViewState({ type: 'movie-detail', movieId: m.id })}
                          className="cine-card"
                          style={{ textAlign: 'left', padding: '0.875rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.625rem' }}
                        >
                          <img
                            src={m.poster}
                            alt={m.title}
                            loading="lazy"
                            decoding="async"
                            style={{ width: '100%', aspectRatio: '2 / 3', objectFit: 'cover', borderRadius: 'var(--radius-input)' }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <h4 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '0.875rem', color: 'var(--text-primary)' }}>
                              {m.title}
                            </h4>
                            <RatingBadge value={m.rating} maxScale={10} variant="inline" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {savedEvents.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <h3 className="cine-section-eyebrow">Saved Live Events &amp; Experiences ({savedEvents.length})</h3>
                    <div className="cine-crew-grid">
                      {savedEvents.map((ev) => {
                        const evSummary = computeCommunitySummary(getItemReviews(ev.id));
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setViewState({ type: 'event-detail', eventId: ev.id })}
                            className="cine-card"
                            style={{ textAlign: 'left', padding: '0.875rem', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
                          >
                            <img
                              src={ev.image}
                              alt={ev.title}
                              loading="lazy"
                              decoding="async"
                              style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 'var(--radius-input)' }}
                            />
                            <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                              <h4 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '0.95rem', color: 'var(--text-primary)' }}>
                                {ev.title}
                              </h4>
                              <p className="type-meta cine-truncate" style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                                <Calendar size={14} style={{ color: 'var(--brand-orange)', flexShrink: 0 }} />
                                <span className="cine-truncate">{ev.fullDate} · {ev.venueName}</span>
                              </p>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', paddingTop: '2px' }}>
                                <span className="type-meta" style={{ fontSize: '12px', color: 'var(--brand-orange)', fontWeight: 500 }}>
                                  {ev.scheduled ? 'From ₹' + ev.startingPrice : ev.fullDate}
                                </span>
                                {evSummary.count > 0 && evSummary.average !== null && (
                                  <RatingBadge value={evSummary.average} maxScale={5} showScale variant="inline" />
                                )}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Tab 3: Offers */}
        {activeTab === 'offers' && (
          <div className="cine-review-grid">
            <div className="cine-card" style={{ padding: '1.5rem', borderColor: 'rgba(255,61,0,0.4)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Tag size={20} style={{ color: 'var(--brand-orange)' }} />
                <span className="type-meta" style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--brand-orange)' }}>
                  CINE2026
                </span>
              </div>
              <h4 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>
                15% off your subtotal
              </h4>
              <p style={{ fontSize: '12px', lineHeight: 1.6, color: 'var(--text-muted)' }}>
                Apply at checkout before the convenience fee.
              </p>
            </div>

            <div className="cine-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={20} style={{ color: 'var(--color-amber-light)' }} />
                <span className="type-meta" style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--color-amber-light)' }}>
                  VIP50
                </span>
              </div>
              <h4 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>
                25% off your subtotal
              </h4>
              <p style={{ fontSize: '12px', lineHeight: 1.6, color: 'var(--text-muted)' }}>
                Apply at checkout before the convenience fee.
              </p>
            </div>
          </div>
        )}

        {/* Tab 4: Settings */}
        {activeTab === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', maxWidth: '42rem' }}>
            <div className="cine-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.05rem' }}>
                  Account Profile Record
                </h3>
                <span className="cine-badge cine-badge-muted">User Document</span>
              </div>
              {isAuthenticated && currentUser ? (
                <AccountSettings />
              ) : (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                    You are currently browsing as a guest. Sign in to view your stored profile record.
                  </p>
                  <button
                    type="button"
                    onClick={() => openAuthModal('user')}
                    className="cine-btn cine-btn-primary"
                  >
                    Sign In
                  </button>
                </div>
              )}
            </div>

            <div className="cine-card" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.05rem' }}>Preferences</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBlock: '0.5rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span>Appearance Theme</span>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="cine-btn cine-btn-secondary"
                    style={{ minHeight: '36px', padding: '0.375rem 0.75rem' }}
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun size={14} style={{ color: 'var(--color-amber-light)' }} />
                        <span>Dark Mode</span>
                      </>
                    ) : (
                      <>
                        <Moon size={14} />
                        <span>Light Mode</span>
                      </>
                    )}
                  </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingBlock: '0.5rem' }}>
                  <span>Default Currency</span>
                  <span className="type-meta" style={{ fontWeight: 500, color: 'var(--brand-orange)' }}>INR (₹)</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
