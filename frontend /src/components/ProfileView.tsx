import React, { useState, useEffect } from 'react';
import { useBooking } from '../context/BookingContext';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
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
  Moon
} from 'lucide-react';
import { RatingBadge } from './Rating';
import { computeCommunitySummary } from '../utils/ratings';

interface ProfileViewProps {
  initialTab?: 'tickets' | 'saved' | 'offers' | 'settings';
}

export const ProfileView: React.FC<ProfileViewProps> = ({ initialTab = 'tickets' }) => {
  const { myTickets, savedItemIds, movies, events, setViewState, getItemReviews } = useBooking();
  const { currentUser, isAdmin, logout, openAuthModal } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<'tickets' | 'saved' | 'offers' | 'settings'>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const savedMovies = movies.filter((m) => savedItemIds.includes(m.id));
  const savedEvents = events.filter((e) => savedItemIds.includes(e.id));

  const initials = currentUser?.fullName
    ? currentUser.fullName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'KH';

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] pt-16 sm:pt-20 md:pt-24 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-20">
      <div className="cine-container space-y-6 sm:space-y-8">
        {/* Back Button */}
        <button
          type="button"
          onClick={() => setViewState({ type: 'home' })}
          className="inline-flex items-center gap-2 type-nav text-[13px] text-[var(--text-secondary)] hover:text-[var(--brand-orange)] transition-colors cursor-pointer py-1.5"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Catalogue
        </button>

        {/* Profile User Header Banner */}
        <div className="rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] p-5 sm:p-7 lg:p-8 flex flex-col lg:flex-row items-center justify-between gap-5 sm:gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 min-w-0 w-full lg:w-auto">
            <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-circle bg-[var(--brand-orange)] flex items-center justify-center font-display font-semibold tracking-[-0.02em] text-black text-xl sm:text-2xl shadow-[0_0_20px_rgba(255,77,0,0.4)]">
              {initials}
            </div>

            <div className="text-center sm:text-left space-y-1.5 min-w-0 flex-1">
              <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                <h1 className="font-display font-semibold text-xl sm:text-2xl tracking-[-0.02em] text-[var(--text-primary)]">
                  {currentUser?.fullName || 'Koushik Hashcode'}
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-badge font-mono text-[10px] font-medium uppercase tracking-[0.08em] border ${
                    isAdmin
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                      : 'bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] border-[var(--brand-orange)]/30'
                  }`}
                >
                  {isAdmin ? 'Administrator Privileges' : 'Verified Cinephile'}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] font-mono tabular-nums break-all sm:break-normal">
                {currentUser?.email || 'koushik.hashcode@gmail.com'} • {currentUser?.phone || '+91 98112 23344'}
              </p>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center justify-center lg:justify-end flex-wrap gap-2.5 w-full lg:w-auto">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setViewState({ type: 'admin', initialTab: 'venues' })}
                className="flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-button bg-amber-500 hover:bg-amber-400 text-black type-button text-xs transition-all cursor-pointer shadow-lg"
              >
                <Shield className="w-4 h-4" />
                <span>Admin Studio</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => openAuthModal('user')}
              className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--surface-card)] border border-[var(--border-subtle)] type-button text-xs text-[var(--text-primary)] transition-colors cursor-pointer"
              title="Switch Account"
            >
              <Key className="w-3.5 h-3.5 text-[var(--brand-orange)]" />
              <span>Switch User</span>
            </button>

            <button
              type="button"
              onClick={() => {
                logout();
                setViewState({ type: 'home' });
              }}
              className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-button bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 type-button text-xs text-red-400 transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Profile Tabs Navigation */}
        <div
          role="tablist"
          aria-label="Profile sections"
          className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5 overflow-x-auto no-scrollbar cine-bleed-x sm:mx-0 sm:px-0"
        >
          {[
            { id: 'tickets', label: 'My Tickets & Passes', count: myTickets.length, icon: <Ticket className="w-4 h-4" /> },
            { id: 'saved', label: 'Saved Wishlist', count: savedMovies.length + savedEvents.length, icon: <Heart className="w-4 h-4" /> },
            { id: 'offers', label: 'Offers & Coupons', count: 2, icon: <Tag className="w-4 h-4" /> },
            { id: 'settings', label: 'Preferences', icon: <Settings className="w-4 h-4" /> }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-tab type-nav text-[13px] transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'bg-[var(--brand-orange)] text-black shadow-md'
                  : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] rounded-full font-mono font-medium tabular-nums ${
                    activeTab === tab.id ? 'bg-black text-white' : 'bg-[var(--bg-primary)] text-[var(--brand-orange)]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Tab Content 1: My Digital Tickets */}
        {activeTab === 'tickets' && (
          <div className="space-y-6">
            {myTickets.length === 0 ? (
              <div className="text-center py-14 sm:py-16 px-4 bg-[var(--surface-card)] rounded-card border border-[var(--border-subtle)] space-y-3">
                <Ticket className="w-12 h-12 mx-auto text-[var(--text-muted)] opacity-50" />
                <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                  No Tickets Found
                </h3>
                <p className="font-serif-editorial text-sm text-[var(--text-muted)]">
                  Book your next movie or live concert experience now
                </p>
                <button
                  type="button"
                  onClick={() => setViewState({ type: 'home' })}
                  className="px-6 py-3 min-h-[44px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs cursor-pointer"
                >
                  Explore Catalogue
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {myTickets.map((tkt) => (
                  <button
                    key={tkt.ticketId}
                    type="button"
                    onClick={() => setViewState({ type: 'ticket-success', ticket: tkt })}
                    className="w-full text-left p-4 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] hover:border-[var(--brand-orange)]/60 transition-all cursor-pointer space-y-4 shadow-lg group"
                  >
                    <div className="flex items-start gap-3.5 sm:gap-4">
                      <img
                        src={tkt.poster}
                        alt={tkt.title}
                        loading="lazy"
                        decoding="async"
                        className="w-16 h-24 object-cover rounded-button shrink-0"
                      />
                      <div className="space-y-1 min-w-0 flex-1">
                        <span className="inline-block px-2 py-0.5 rounded-badge bg-[var(--brand-orange)]/15 text-[var(--brand-orange)] font-mono text-[10px] font-medium uppercase tracking-[0.08em]">
                          {tkt.format || 'IMAX'}
                        </span>
                        <h3 className="font-display font-medium text-base tracking-[-0.01em] text-[var(--text-primary)] group-hover:text-[var(--brand-orange)] transition-colors truncate">
                          {tkt.title}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] truncate">
                          {tkt.venue}, {tkt.city}
                        </p>
                        <p className="text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                          {tkt.date} @ {tkt.time}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 flex-wrap border-t border-[var(--border-subtle)] pt-3.5 text-xs">
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] block">
                          Seats
                        </span>
                        <span className="font-mono font-medium tabular-nums text-[var(--brand-orange)]">
                          {tkt.seats.join(', ')}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 text-[var(--brand-orange)] type-button text-xs shrink-0">
                        <QrCode className="w-4 h-4" />
                        <span>View Pass →</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab Content 2: Saved Wishlist (Movies + Events) */}
        {activeTab === 'saved' && (
          <div className="space-y-8">
            {savedMovies.length === 0 && savedEvents.length === 0 ? (
              <div className="text-center py-14 sm:py-16 px-4 bg-[var(--surface-card)] rounded-card border border-[var(--border-subtle)] space-y-2">
                <Heart className="w-10 h-10 mx-auto text-[var(--text-muted)] opacity-50" />
                <p className="font-serif-editorial text-sm text-[var(--text-secondary)]">
                  Your wishlist is empty
                </p>
              </div>
            ) : (
              <>
                {savedMovies.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--brand-orange)] font-medium">
                      Saved Films ({savedMovies.length})
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                      {savedMovies.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setViewState({ type: 'movie-detail', movieId: m.id })}
                          className="text-left p-3 sm:p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] cursor-pointer hover:border-[var(--brand-orange)] transition-all space-y-2.5"
                        >
                          <img
                            src={m.poster}
                            alt={m.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full aspect-[2/3] object-cover rounded-input"
                          />
                          <div className="space-y-1 min-w-0">
                            <h4 className="font-display font-medium text-sm tracking-[-0.01em] text-[var(--text-primary)] truncate">
                              {m.title}
                            </h4>
                            <RatingBadge
                              value={m.rating}
                              maxScale={10}
                              variant="inline"
                              className="text-[var(--text-secondary)]"
                            />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {savedEvents.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="text-[11px] font-mono uppercase tracking-[0.1em] text-[var(--brand-orange)] font-medium">
                      Saved Live Events & Experiences ({savedEvents.length})
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                      {savedEvents.map((ev) => {
                        const evSummary = computeCommunitySummary(getItemReviews(ev.id));
                        return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => setViewState({ type: 'event-detail', eventId: ev.id })}
                          className="text-left p-3.5 sm:p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] cursor-pointer hover:border-[var(--brand-orange)] transition-all space-y-3"
                        >
                          <img
                            src={ev.image}
                            alt={ev.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full aspect-[16/10] object-cover rounded-input"
                          />
                          <div className="space-y-1 min-w-0">
                            <h4 className="font-display font-medium text-sm sm:text-base tracking-[-0.01em] text-[var(--text-primary)] truncate">
                              {ev.title}
                            </h4>
                            <p className="text-xs font-mono text-[var(--text-muted)] flex items-center gap-1.5 truncate">
                              <Calendar className="w-3.5 h-3.5 text-[var(--brand-orange)] shrink-0" />
                              <span className="truncate">{ev.fullDate} · {ev.venueName}</span>
                            </p>
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <span className="text-xs font-mono tabular-nums text-[var(--brand-orange)] font-medium">
                                From ₹{ev.startingPrice}
                              </span>
                              {evSummary.count > 0 && evSummary.average !== null && (
                                <RatingBadge
                                  value={evSummary.average}
                                  maxScale={5}
                                  showScale
                                  variant="inline"
                                  className="text-[var(--text-secondary)]"
                                />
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

        {/* Tab Content 3: Offers */}
        {activeTab === 'offers' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            <div className="p-5 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--brand-orange)]/40 space-y-3">
              <div className="flex items-center gap-2">
                <Tag className="w-5 h-5 text-[var(--brand-orange)]" />
                <span className="font-mono font-medium tracking-[0.06em] text-sm text-[var(--brand-orange)]">
                  CINE2026
                </span>
              </div>
              <h4 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                15% Off on IMAX & Dolby Tickets
              </h4>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Valid for all bookings above ₹500. Enter code at checkout.
              </p>
            </div>

            <div className="p-5 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-400" />
                <span className="font-mono font-medium tracking-[0.06em] text-sm text-amber-400">
                  VIP50
                </span>
              </div>
              <h4 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                25% Discount on Recliner Lounges
              </h4>
              <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                Valid for premium VIP recliner seats on weekends.
              </p>
            </div>
          </div>
        )}

        {/* Tab Content 4: Settings */}
        {activeTab === 'settings' && (
          <div className="space-y-6 max-w-2xl">
            <div className="p-5 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="font-display font-medium text-base sm:text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                  Logical Schema Account Profile
                </h3>
                <span className="px-2 py-0.5 rounded-badge bg-[var(--surface-elevated)] border border-[var(--border-subtle)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-muted)]">
                  User Table
                </span>
              </div>
              <div className="space-y-2.5 text-xs font-mono tabular-nums">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-2 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">Object _id (PK):</span>
                  <span className="text-[var(--text-primary)] font-medium break-all sm:text-right">
                    {currentUser?._id || '670000000000000000000002'}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-2 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">fullName:</span>
                  <span className="text-[var(--text-primary)]">{currentUser?.fullName || 'Koushik Hashcode'}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-2 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">email (Unique):</span>
                  <span className="text-[var(--brand-orange)] break-all sm:text-right">
                    {currentUser?.email || 'koushik.hashcode@gmail.com'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 py-2 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">role (RBAC Enum):</span>
                  <span
                    className={`px-2 py-0.5 rounded-badge text-[10px] font-medium uppercase tracking-[0.08em] ${
                      isAdmin ? 'bg-amber-500/20 text-amber-400' : 'bg-[var(--brand-orange)]/20 text-[var(--brand-orange)]'
                    }`}
                  >
                    {currentUser?.role || 'user'}
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-2 border-b border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">phone:</span>
                  <span className="text-[var(--text-primary)]">{currentUser?.phone || '+91 98112 23344'}</span>
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 py-2">
                  <span className="text-[var(--text-muted)]">createdAt:</span>
                  <span className="text-[var(--text-muted)] break-all sm:text-right">
                    {currentUser?.createdAt || '2026-02-15T14:30:00Z'}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-4">
              <h3 className="font-display font-medium text-base sm:text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                Preferences
              </h3>
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 py-2 border-b border-[var(--border-subtle)]">
                  <span>Appearance Theme</span>
                  <button
                    type="button"
                    onClick={toggleTheme}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-button bg-[var(--surface-elevated)] border border-[var(--border-subtle)] hover:border-[var(--brand-orange)] text-[var(--text-primary)] font-medium transition-colors cursor-pointer"
                  >
                    {theme === 'dark' ? (
                      <>
                        <Sun className="w-3.5 h-3.5 text-amber-400" />
                        <span>Dark Mode</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-3.5 h-3.5 text-slate-700" />
                        <span>Light Mode</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 py-2 border-b border-[var(--border-subtle)]">
                  <span>Email Notifications</span>
                  <span className="font-medium text-[var(--brand-orange)]">Enabled</span>
                </div>
                <div className="flex items-center justify-between gap-2 py-2 border-b border-[var(--border-subtle)]">
                  <span>SMS Booking Alerts</span>
                  <span className="font-medium text-[var(--brand-orange)]">Enabled</span>
                </div>
                <div className="flex items-center justify-between gap-2 py-2">
                  <span>Default Currency</span>
                  <span className="font-mono font-medium tabular-nums text-[var(--brand-orange)]">INR (₹)</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
