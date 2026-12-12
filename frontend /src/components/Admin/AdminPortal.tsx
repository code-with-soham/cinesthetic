import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { schemaDb } from '../../data/schemaStore';
import {
  DbVenue,
  DbHall,
  DbSeat,
  DbEvent,
  DbShow,
  DbBooking,
  DbPayment,
  SeatType,
  EventCategory,
  VenueStatus,
  EventStatus
} from '../../types/schema';
import { CITIES } from '../../data/mockData';
import {
  Building2,
  Armchair,
  Film,
  Calendar,
  DollarSign,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Database,
  Shield,
  Layers,
  ArrowLeft,
  RefreshCw,
  Search,
  X,
  Sparkles
} from 'lucide-react';
import { AdminMetadataPanel } from './AdminMetadataPanel';
import { metadataClient } from '../../services/metadataClient';

interface AdminPortalProps {
  initialTab?: 'venues' | 'seats' | 'events' | 'shows' | 'bookings' | 'schema' | 'metadata';
}

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({ initialTab = 'venues' }) => {
  const { currentUser, isAdmin, logout, openAuthModal, ensureAdminSession } = useAuth();
  const {
    setViewState,
    movies,
    addCatalogMovie,
    applyTmdbEnrichment,
    markMovieNeedsReview,
  } = useBooking();

  const [activeTab, setActiveTab] = useState<'venues' | 'seats' | 'events' | 'shows' | 'bookings' | 'schema' | 'metadata'>(initialTab);
  const [searchTerm, setSearchTerm] = useState('');

  // Live Data State
  const [venues, setVenues] = useState<DbVenue[]>([]);
  const [halls, setHalls] = useState<DbHall[]>([]);
  const [seats, setSeats] = useState<DbSeat[]>([]);
  const [events, setEvents] = useState<DbEvent[]>([]);
  const [shows, setShows] = useState<DbShow[]>([]);
  const [bookings, setBookings] = useState<DbBooking[]>([]);
  const [payments, setPayments] = useState<DbPayment[]>([]);

  // Selected Hall for Seat Matrix
  const [selectedHallId, setSelectedHallId] = useState<string>('');

  // Modals & Forms
  const [showAddVenueModal, setShowAddVenueModal] = useState(false);
  const [showAddHallModal, setShowAddHallModal] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [showAddShowModal, setShowAddShowModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form States - Venue
  const [newVenue, setNewVenue] = useState({
    name: '',
    city: 'Maharashtra',
    address: '',
    description: '',
    status: 'active' as VenueStatus,
    amenities: 'Laser IMAX, Dolby Atmos, Recliners, Gourmet Food'
  });

  // Form States - Hall
  const [newHall, setNewHall] = useState({
    venueId: '',
    name: '',
    totalRows: 8,
    seatsPerRow: 12
  });

  // Form States - Event
  const [newEvent, setNewEvent] = useState({
    title: '',
    category: 'movies' as EventCategory,
    description: '',
    duration: 150,
    language: 'Hindi, English',
    posterUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=800&auto=format&fit=crop',
    bannerUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1920&auto=format&fit=crop',
    ageRating: 'UA 16+' as const,
    status: 'active' as EventStatus
  });

  // Form States - Show
  const [newShow, setNewShow] = useState({
    eventId: '',
    hallId: '',
    startTime: '2026-10-25T18:30',
    endTime: '2026-10-25T21:15',
    price: 450,
    format: 'IMAX 3D',
    status: 'scheduled' as const
  });

  const refreshData = () => {
    const v = schemaDb.getVenues();
    setVenues(v);
    const h = schemaDb.getHalls();
    setHalls(h);
    if (!selectedHallId && h.length > 0) {
      setSelectedHallId(h[0]._id);
    }
    const e = schemaDb.getEvents();
    setEvents(e);
    const s = schemaDb.getShows();
    setShows(s);
    const b = schemaDb.getBookings();
    setBookings(b);
    const p = schemaDb.getPayments();
    setPayments(p);

    if (newHall.venueId === '' && v.length > 0) {
      setNewHall((prev) => ({ ...prev, venueId: v[0]._id }));
    }
    if (newShow.eventId === '' && e.length > 0) {
      setNewShow((prev) => ({ ...prev, eventId: e[0]._id }));
    }
    if (newShow.hallId === '' && h.length > 0) {
      setNewShow((prev) => ({ ...prev, hallId: h[0]._id }));
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    if (selectedHallId) {
      setSeats(schemaDb.getSeats(selectedHallId));
    }
  }, [selectedHallId]);

  // Clear search when switching tabs
  useEffect(() => {
    setSearchTerm('');
  }, [activeTab]);

  // Escape key closes open modal
  useEffect(() => {
    const anyModalOpen =
      showAddVenueModal || showAddHallModal || showAddEventModal || showAddShowModal || Boolean(confirmDialog);
    if (!anyModalOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowAddVenueModal(false);
        setShowAddHallModal(false);
        setShowAddEventModal(false);
        setShowAddShowModal(false);
        setConfirmDialog(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showAddVenueModal, showAddHallModal, showAddEventModal, showAddShowModal, confirmDialog]);

  const showNotify = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3500);
  };

  // --- ACTIONS ---
  const handleCreateVenue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVenue.name.trim() || !newVenue.address.trim()) {
      showNotify('error', 'Please fill in Venue Name and Address.');
      return;
    }
    const created = schemaDb.addVenue({
      name: newVenue.name.trim(),
      city: newVenue.city,
      address: newVenue.address.trim(),
      description: newVenue.description.trim() || 'Modern premier exhibition venue.',
      status: newVenue.status,
      amenities: newVenue.amenities.split(',').map((a) => a.trim()).filter(Boolean)
    });
    refreshData();
    setShowAddVenueModal(false);
    setNewVenue({
      name: '',
      city: 'Maharashtra',
      address: '',
      description: '',
      status: 'active',
      amenities: 'Laser IMAX, Dolby Atmos, Recliners, Gourmet Food'
    });
    showNotify('success', `Venue "${created.name}" created successfully!`);
  };

  const handleDeleteVenue = (id: string, name: string) => {
    setConfirmDialog({
      title: 'Delete Venue',
      message: `Are you sure you want to delete "${name}"? Associated auditoriums may become unlinked.`,
      confirmLabel: 'Delete Venue',
      onConfirm: () => {
        schemaDb.deleteVenue(id);
        refreshData();
        showNotify('success', `Venue "${name}" removed.`);
      }
    });
  };

  const handleCreateHall = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHall.venueId || !newHall.name.trim()) {
      showNotify('error', 'Please select a venue and enter a hall name.');
      return;
    }
    const created = schemaDb.addHall({
      venueId: newHall.venueId,
      name: newHall.name.trim(),
      totalRows: Number(newHall.totalRows) || 8,
      seatsPerRow: Number(newHall.seatsPerRow) || 12
    });
    refreshData();
    setSelectedHallId(created._id);
    setShowAddHallModal(false);
    setNewHall({
      venueId: venues[0]?._id || '',
      name: '',
      totalRows: 8,
      seatsPerRow: 12
    });
    showNotify('success', `Hall "${created.name}" and ${created.capacity} seats generated!`);
  };

  const handleDeleteHall = (id: string, name: string) => {
    setConfirmDialog({
      title: 'Delete Hall',
      message: `Delete hall "${name}" and all of its configured seats?`,
      confirmLabel: 'Delete Hall',
      onConfirm: () => {
        schemaDb.deleteHall(id);
        refreshData();
        showNotify('success', `Hall "${name}" deleted.`);
      }
    });
  };

  const handleToggleSeatType = (seatId: string, currentType: SeatType) => {
    const cycleOrder: SeatType[] = ['regular', 'premium', 'vip', 'recliner'];
    const nextIdx = (cycleOrder.indexOf(currentType) + 1) % cycleOrder.length;
    const nextType = cycleOrder[nextIdx];
    schemaDb.updateSeatType(seatId, nextType);
    setSeats(schemaDb.getSeats(selectedHallId));
  };

  const handleRegenerateSeats = (rows: number, cols: number) => {
    if (!selectedHallId) return;
    const newS = schemaDb.regenerateHallSeats(selectedHallId, rows, cols);
    setSeats(newS);
    showNotify('success', `Rebuilt ${newS.length} seats for this hall.`);
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title.trim()) {
      showNotify('error', 'Event title is required.');
      return;
    }
    const created = schemaDb.addEvent({
      title: newEvent.title.trim(),
      category: newEvent.category,
      description: newEvent.description.trim() || 'Premier entertainment experience.',
      duration: Number(newEvent.duration) || 120,
      language: newEvent.language,
      posterUrl: newEvent.posterUrl,
      bannerUrl: newEvent.bannerUrl,
      ageRating: newEvent.ageRating,
      status: newEvent.status,
      ticketCountBooked: 0
    });
    refreshData();
    setShowAddEventModal(false);

    // Phase 8: Automatic TMDB enrichment for newly added movies
    if (created.category === 'movies') {
      const langs = created.language
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean);
      const { created: addedToCatalog, movie: catalogMovie } = addCatalogMovie({
        title: created.title,
        synopsis: created.description,
        durationMinutes: created.duration,
        languages: langs,
        poster: created.posterUrl,
        backdrop: created.bannerUrl,
        certification: created.ageRating,
      });

      if (addedToCatalog) {
        void (async () => {
          try {
            const status = await metadataClient.getStatus();
            if (!status.configured) return;
            const token = await ensureAdminSession();
            if (!token) return;
            const match = await metadataClient.matchMovie(
              {
                title: catalogMovie.title,
                releaseDate: catalogMovie.releaseDate,
                releaseYear: catalogMovie.releaseYear,
                language: catalogMovie.language,
              },
              token
            );
            if (match.status === 'auto_matched' && match.bestMatch) {
              const details = await metadataClient.getMovieDetails(match.bestMatch.candidate.tmdbId);
              applyTmdbEnrichment(catalogMovie.id, details.movie, match.bestMatch.score);
              showNotify('success', `Auto-enriched "${created.title}" from TMDB!`);
            } else if (match.status === 'needs_confirmation') {
              markMovieNeedsReview(
                catalogMovie.id,
                'Multiple TMDB candidates found — confirm match in 6. TMDB Metadata.'
              );
            }
          } catch {
            // Keep newly added movie safely published with pending sync status
          }
        })();
      }
    }

    setNewEvent({
      title: '',
      category: 'movies',
      description: '',
      duration: 150,
      language: 'Hindi, English',
      posterUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?q=80&w=800&auto=format&fit=crop',
      bannerUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1920&auto=format&fit=crop',
      ageRating: 'UA 16+',
      status: 'active'
    });
    showNotify(
      'success',
      created.category === 'movies'
        ? `Movie "${created.title}" published and queued for TMDB metadata enrichment!`
        : `Event "${created.title}" published live!`
    );
  };

  const handleDeleteEvent = (id: string, title: string) => {
    setConfirmDialog({
      title: 'Delete Event',
      message: `Are you sure you want to archive and remove "${title}" from the catalogue?`,
      confirmLabel: 'Delete Event',
      onConfirm: () => {
        schemaDb.deleteEvent(id);
        refreshData();
        showNotify('success', `Event "${title}" deleted.`);
      }
    });
  };

  const handleCreateShow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShow.eventId || !newShow.hallId) {
      showNotify('error', 'Select both an Event and Hall.');
      return;
    }
    const created = schemaDb.addShow({
      eventId: newShow.eventId,
      hallId: newShow.hallId,
      startTime: newShow.startTime,
      endTime: newShow.endTime,
      price: Number(newShow.price) || 350,
      format: newShow.format,
      status: newShow.status
    });
    refreshData();
    setShowAddShowModal(false);
    showNotify('success', `Show scheduled with base price ₹${created.price}!`);
  };

  const handleDeleteShow = (id: string) => {
    setConfirmDialog({
      title: 'Delete Scheduled Show',
      message: 'Are you sure you want to delete this scheduled showtime?',
      confirmLabel: 'Delete Show',
      onConfirm: () => {
        schemaDb.deleteShow(id);
        refreshData();
        showNotify('success', 'Show deleted.');
      }
    });
  };

  const handleResetDatabase = () => {
    setConfirmDialog({
      title: 'Reset Seed Database',
      message: 'Reset all venues, halls, seats, events, shows, and bookings back to the original seed state?',
      confirmLabel: 'Reset Database',
      onConfirm: () => {
        schemaDb.resetToSeed();
        refreshData();
        showNotify('success', 'Database restored to initial seed models.');
      }
    });
  };

  const currentHall = halls.find((h) => h._id === selectedHallId);
  const totalRevenue = bookings.reduce((sum, b) => sum + b.totalAmount, 0);
  const allUsers = schemaDb.getAllUsers();

  const normalizedQuery = searchTerm.trim().toLowerCase();

  const filteredVenues = useMemo(() => {
    if (!normalizedQuery) return venues;
    return venues.filter(
      (v) =>
        v.name.toLowerCase().includes(normalizedQuery) ||
        v.city.toLowerCase().includes(normalizedQuery) ||
        v.address.toLowerCase().includes(normalizedQuery)
    );
  }, [venues, normalizedQuery]);

  const filteredEvents = useMemo(() => {
    if (!normalizedQuery) return events;
    return events.filter(
      (ev) =>
        ev.title.toLowerCase().includes(normalizedQuery) ||
        ev.category.toLowerCase().includes(normalizedQuery) ||
        ev.language.toLowerCase().includes(normalizedQuery)
    );
  }, [events, normalizedQuery]);

  const filteredShows = useMemo(() => {
    if (!normalizedQuery) return shows;
    return shows.filter((show) => {
      const event = events.find((e) => e._id === show.eventId);
      const hall = halls.find((h) => h._id === show.hallId);
      const venue = hall ? venues.find((v) => v._id === hall.venueId) : null;
      return (
        (event?.title || '').toLowerCase().includes(normalizedQuery) ||
        (venue?.name || '').toLowerCase().includes(normalizedQuery) ||
        (show.format || '').toLowerCase().includes(normalizedQuery)
      );
    });
  }, [shows, events, halls, venues, normalizedQuery]);

  const filteredBookings = useMemo(() => {
    if (!normalizedQuery) return bookings;
    return bookings.filter((booking) => {
      const user = allUsers.find((u) => u._id === booking.userId);
      return (
        booking._id.toLowerCase().includes(normalizedQuery) ||
        (user?.fullName || '').toLowerCase().includes(normalizedQuery) ||
        (user?.email || '').toLowerCase().includes(normalizedQuery) ||
        (booking.seatLabels || []).join(' ').toLowerCase().includes(normalizedQuery)
      );
    });
  }, [bookings, allUsers, normalizedQuery]);

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] pt-24 pb-24 flex items-center justify-center">
        <div className="cine-container max-w-lg">
          <div className="rounded-card bg-[var(--surface-card)] border border-[var(--border-strong)] p-6 sm:p-8 text-center space-y-5 shadow-2xl">
            <div className="w-12 h-12 mx-auto rounded-button bg-[var(--brand-orange)]/15 border border-[var(--brand-orange)]/30 text-[var(--brand-orange)] flex items-center justify-center">
              <Shield className="w-6 h-6" />
            </div>
            <div className="space-y-2">
              <span className="inline-block px-2.5 py-0.5 rounded-badge bg-amber-500/15 border border-amber-500/30 text-amber-400 font-mono text-[10px] uppercase tracking-[0.08em]">
                Protected Portal
              </span>
              <h1 className="font-display font-semibold text-xl sm:text-2xl tracking-[-0.02em] text-[var(--text-primary)]">
                Administrator Sign-In Required
              </h1>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Admin Operations Studio is restricted to authorized administrators. Sign in with an administrator account to manage venues, halls, showtimes, bookings, and TMDB metadata.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => openAuthModal('admin')}
                className="w-full sm:w-auto px-5 py-3 min-h-[44px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Shield className="w-4 h-4" />
                <span>Sign In as Admin</span>
              </button>
              <button
                type="button"
                onClick={() => setViewState({ type: 'home' })}
                className="w-full sm:w-auto px-5 py-3 min-h-[44px] rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[var(--text-primary)] type-button text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Catalogue</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-primary)] pt-16 sm:pt-20 md:pt-24 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] md:pb-24 text-[var(--text-primary)]">
      {/* Top Banner Alert */}
      {notification && (
        <div
          role="status"
          className={`fixed top-16 sm:top-20 inset-x-[var(--gutter-x)] sm:left-auto sm:right-[var(--gutter-x)] sm:max-w-sm z-50 p-4 rounded-card shadow-2xl border text-xs font-semibold flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-200 ${
            notification.type === 'success'
              ? 'bg-emerald-950/95 border-emerald-500/40 text-emerald-300'
              : 'bg-red-950/95 border-red-500/40 text-red-300'
          }`}
        >
          {notification.type === 'success' ? (
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          )}
          <span className="min-w-0 flex-1">{notification.message}</span>
        </div>
      )}

      <div className="cine-container space-y-6 sm:space-y-8">
        {/* Navigation Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5 sm:pb-6">
          <div className="space-y-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setViewState({ type: 'home' })}
              className="inline-flex items-center gap-2 type-nav text-[13px] text-[var(--text-secondary)] hover:text-[var(--brand-orange)] transition-colors cursor-pointer py-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to User Catalogue
            </button>
            <div className="flex items-start sm:items-center gap-3 pt-1">
              <div className="w-10 h-10 shrink-0 rounded-button bg-[var(--brand-orange)]/15 border border-[var(--brand-orange)]/30 flex items-center justify-center text-[var(--brand-orange)]">
                <Shield className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-display font-semibold text-xl sm:text-2xl lg:text-[28px] tracking-[-0.02em] leading-[1.15] text-[var(--text-primary)] flex items-center gap-2 flex-wrap">
                  <span>Admin Operations Studio</span>
                  <span className="px-2 py-0.5 rounded-badge bg-[var(--brand-orange)] text-black font-mono text-[10px] font-medium uppercase tracking-[0.08em]">
                    RBAC Active
                  </span>
                </h1>
                <p className="text-[11px] sm:text-xs text-[var(--text-muted)] font-mono mt-0.5">
                  Logical Schema Controller • Logged in as: {currentUser?.fullName || 'Administrator'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleResetDatabase}
              title="Reset seed data"
              className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[40px] rounded-button bg-[var(--surface-card)] hover:bg-[var(--surface-elevated)] border border-[var(--border-subtle)] type-button text-xs text-[var(--text-secondary)] hover:text-red-400 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Reset Seed</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                setViewState({ type: 'home' });
              }}
              className="flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-button bg-[var(--surface-elevated)] hover:bg-red-500/10 border border-[var(--border-subtle)] hover:border-red-500/30 type-button text-xs text-red-400 transition-colors cursor-pointer"
            >
              Sign Out Admin
            </button>
          </div>
        </div>

        {/* Studio Summary Metrics Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
          <div className="p-3.5 sm:p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-1 min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] flex items-center gap-1">
              <Building2 className="w-3 h-3 text-[var(--brand-orange)] shrink-0" /> Venues
            </span>
            <div className="text-lg sm:text-xl font-mono font-medium tabular-nums text-[var(--text-primary)] truncate">
              {venues.length}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-1 min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] flex items-center gap-1">
              <Layers className="w-3 h-3 text-sky-400 shrink-0" /> Halls
            </span>
            <div className="text-lg sm:text-xl font-mono font-medium tabular-nums text-[var(--text-primary)] truncate">
              {halls.length}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-1 min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] flex items-center gap-1">
              <Film className="w-3 h-3 text-purple-400 shrink-0" /> Events
            </span>
            <div className="text-lg sm:text-xl font-mono font-medium tabular-nums text-[var(--text-primary)] truncate">
              {events.length}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-1 min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] flex items-center gap-1">
              <Calendar className="w-3 h-3 text-emerald-400 shrink-0" /> Shows
            </span>
            <div className="text-lg sm:text-xl font-mono font-medium tabular-nums text-[var(--text-primary)] truncate">
              {shows.length}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-1 min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] flex items-center gap-1">
              <Armchair className="w-3 h-3 text-amber-400 shrink-0" /> Bookings
            </span>
            <div className="text-lg sm:text-xl font-mono font-medium tabular-nums text-[var(--text-primary)] truncate">
              {bookings.length}
            </div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-1 min-w-0">
            <span className="text-[10px] font-mono uppercase tracking-[0.1em] text-[var(--text-muted)] flex items-center gap-1">
              <DollarSign className="w-3 h-3 text-emerald-400 shrink-0" /> Revenue
            </span>
            <div className="text-lg sm:text-xl font-mono font-medium tabular-nums text-emerald-400 truncate">
              ₹{totalRevenue.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Tabs Bar */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-2.5 overflow-x-auto no-scrollbar cine-bleed-x sm:mx-0 sm:px-0"
        >
          {[
            { id: 'venues', label: '1. Venues & Halls', icon: <Building2 className="w-4 h-4" />, count: venues.length },
            { id: 'seats', label: '2. Seat Matrix', icon: <Armchair className="w-4 h-4" /> },
            { id: 'events', label: '3. Events & Movies', icon: <Film className="w-4 h-4" />, count: events.length },
            { id: 'shows', label: '4. Shows', icon: <Calendar className="w-4 h-4" />, count: shows.length },
            { id: 'bookings', label: '5. Bookings', icon: <DollarSign className="w-4 h-4" />, count: bookings.length },
            { id: 'metadata', label: '6. TMDB Metadata', icon: <Sparkles className="w-4 h-4" />, count: movies.length },
            { id: 'schema', label: 'Schema', icon: <Database className="w-4 h-4" /> }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id as any)}
              className={`flex items-center gap-2 px-3.5 sm:px-4 py-2.5 min-h-[42px] rounded-tab type-nav text-xs sm:text-[13px] transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-[var(--brand-orange)] text-black shadow-md'
                  : 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span
                  className={`px-1.5 py-0.5 text-[10px] rounded-full font-mono font-medium tabular-nums ${
                    activeTab === t.id ? 'bg-black text-white' : 'bg-[var(--bg-primary)] text-[var(--brand-orange)]'
                  }`}
                >
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* TAB 1: VENUES & HALLS */}
        {activeTab === 'venues' && (
          <div className="space-y-5 sm:space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                  Venues & Auditorium Halls
                </h3>
                <p className="font-serif-editorial text-[13px] text-[var(--text-muted)]">
                  Add cinema complexes, stadiums, and concert halls located in Indian states.
                </p>
              </div>
              <div className="flex items-center flex-wrap gap-2.5">
                <div className="relative flex-1 sm:flex-initial min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter venues..."
                    className="w-full sm:w-48 pl-9 pr-3 py-2 min-h-[40px] rounded-input bg-[var(--surface-card)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddHallModal(true)}
                  className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 min-h-[40px] rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--surface-card)] border border-[var(--border-subtle)] type-button text-xs text-[var(--text-primary)] transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-sky-400" />
                  <span>Add Hall</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddVenueModal(true)}
                  className="flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 min-h-[40px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs transition-all cursor-pointer shadow-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Venue</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              {filteredVenues.map((venue) => {
                const venueHalls = halls.filter((h) => h.venueId === venue._id);
                return (
                  <div
                    key={venue._id}
                    className="p-4 sm:p-6 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-4 shadow-lg hover:border-[var(--brand-orange)]/40 transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-display font-medium text-base tracking-[-0.01em] text-[var(--text-primary)]">
                            {venue.name}
                          </h4>
                          <span
                            className={`px-2 py-0.5 rounded-badge text-[9px] font-mono uppercase tracking-[0.08em] font-medium ${
                              venue.status === 'active'
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                            }`}
                          >
                            {venue.status}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--brand-orange)] font-medium mt-0.5">{venue.city}, India</p>
                        <p className="text-xs text-[var(--text-muted)] mt-1">{venue.address}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteVenue(venue._id, venue.name)}
                        aria-label={`Delete ${venue.name}`}
                        className="w-9 h-9 shrink-0 flex items-center justify-center text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 rounded-button transition-colors cursor-pointer"
                        title="Delete venue"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="font-serif-editorial text-xs text-[var(--text-secondary)]">{venue.description}</p>

                    <div className="space-y-2.5 pt-2 border-t border-[var(--border-subtle)]">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)]">
                        <span className="tabular-nums">Configured Auditoriums ({venueHalls.length})</span>
                        <button
                          type="button"
                          onClick={() => {
                            setNewHall((prev) => ({ ...prev, venueId: venue._id }));
                            setShowAddHallModal(true);
                          }}
                          className="text-[var(--brand-orange)] type-button text-xs hover:underline cursor-pointer flex items-center gap-1 normal-case tracking-normal py-1"
                        >
                          <Plus className="w-3 h-3" /> New Hall
                        </button>
                      </div>

                      {venueHalls.length === 0 ? (
                        <p className="font-serif-editorial text-xs text-[var(--text-muted)]">
                          No halls added to this venue yet.
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {venueHalls.map((h) => (
                            <div
                              key={h._id}
                              className="p-2.5 rounded-tab bg-[var(--surface-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs min-w-0"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-[var(--text-primary)] truncate">{h.name}</div>
                                <div className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
                                  {h.totalRows}R × {h.seatsPerRow}C • {h.capacity} Seats
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedHallId(h._id);
                                    setActiveTab('seats');
                                  }}
                                  aria-label={`View seat matrix for ${h.name}`}
                                  className="w-8 h-8 flex items-center justify-center text-[var(--brand-orange)] hover:bg-[var(--brand-orange)]/15 rounded-button transition-colors cursor-pointer"
                                  title="View Seat Matrix"
                                >
                                  <Armchair className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteHall(h._id, h.name)}
                                  aria-label={`Delete ${h.name}`}
                                  className="w-8 h-8 flex items-center justify-center text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 rounded-button transition-colors cursor-pointer"
                                  title="Delete Hall"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: SEAT MATRIX CONFIGURATION */}
        {activeTab === 'seats' && (
          <div className="space-y-5 sm:space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                  Interactive Seat Matrix
                </h3>
                <p className="font-serif-editorial text-[13px] text-[var(--text-muted)]">
                  Select a hall to inspect and customize seat tiers (Regular, Premium, VIP, Recliner).
                </p>
              </div>

              <div className="flex flex-col xs:flex-row xs:items-center gap-2 w-full md:w-auto">
                <label
                  htmlFor="admin-hall-select"
                  className="text-[11px] font-mono uppercase tracking-[0.08em] text-[var(--text-muted)] shrink-0"
                >
                  Select Hall:
                </label>
                <select
                  id="admin-hall-select"
                  value={selectedHallId}
                  onChange={(e) => setSelectedHallId(e.target.value)}
                  className="w-full md:w-auto min-h-[42px] px-3 py-2 rounded-input bg-[var(--surface-card)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)]"
                >
                  {halls.map((h) => {
                    const venue = venues.find((v) => v._id === h.venueId);
                    return (
                      <option key={h._id} value={h._id}>
                        {h.name} ({venue?.name || 'Venue'})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            {currentHall && (
              <div className="p-4 sm:p-5 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-2 flex-wrap">
                    <Layers className="w-4 h-4 text-sky-400 shrink-0" />
                    <span>{currentHall.name}</span>
                    <span className="text-xs font-mono tabular-nums text-[var(--text-muted)]">
                      ({seats.length} total seats)
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Tip: Tap any seat to cycle its tier (Regular → Premium → VIP → Recliner).
                  </p>
                </div>

                <div className="flex items-center gap-3 flex-wrap text-xs">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-badge bg-slate-700 inline-block" /> Regular
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-badge bg-sky-600 inline-block" /> Premium
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-badge bg-amber-500 inline-block" /> VIP
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-badge bg-[var(--brand-orange)] inline-block" /> Recliner
                  </div>
                </div>
              </div>
            )}

            {/* Visual Seat Grid */}
            <div className="p-4 sm:p-8 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-6">
              <div className="max-w-md mx-auto text-center">
                <div className="h-2 w-full rounded-full bg-gradient-to-r from-transparent via-[var(--brand-orange)] to-transparent shadow-[0_0_15px_rgba(255,77,0,0.5)] mb-2" />
                <span className="text-[10px] font-mono tracking-[0.14em] uppercase text-[var(--text-muted)]">
                  Projection Screen / Stage
                </span>
              </div>

              {seats.length === 0 ? (
                <div className="text-center py-12 text-xs text-[var(--text-muted)]">
                  No seats generated for this hall yet. Click below to generate seats.
                </div>
              ) : (
                <div className="overflow-x-auto pb-2">
                  <div className="w-max mx-auto space-y-2.5 px-2">
                    {Array.from(new Set(seats.map((s) => s.rowLabel))).map((row) => {
                      const rowSeats = seats
                        .filter((s) => s.rowLabel === row)
                        .sort((a, b) => a.seatNumber - b.seatNumber);

                      return (
                        <div key={row} className="flex items-center gap-2">
                          <span className="w-6 text-center font-mono font-medium text-xs text-[var(--text-muted)] shrink-0">
                            {row}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {rowSeats.map((seat) => {
                              let color = 'bg-slate-700 text-slate-200 hover:bg-slate-600';
                              if (seat.seatType === 'premium') color = 'bg-sky-600 text-white hover:bg-sky-500';
                              if (seat.seatType === 'vip') color = 'bg-amber-500 text-black hover:bg-amber-400 font-medium';
                              if (seat.seatType === 'recliner') {
                                color = 'bg-[var(--brand-orange)] text-black hover:bg-[var(--brand-orange-hover)] font-medium';
                              }

                              return (
                                <button
                                  key={seat._id}
                                  type="button"
                                  onClick={() => handleToggleSeatType(seat._id, seat.seatType)}
                                  aria-label={`Seat ${seat.rowLabel}${seat.seatNumber}, ${seat.seatType}`}
                                  className={`w-8 h-8 rounded-badge text-[10px] font-mono tabular-nums flex items-center justify-center transition-all cursor-pointer shadow-sm ${color}`}
                                  title={`${seat.rowLabel}${seat.seatNumber} (${seat.seatType}) - Click to change`}
                                >
                                  {seat.seatNumber}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {currentHall && (
                <div className="pt-5 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span className="text-xs font-mono text-[var(--text-muted)]">
                    Re-generate layout dimensions:
                  </span>
                  <div className="flex items-center flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleRegenerateSeats(6, 10)}
                      className="px-3 py-2 min-h-[38px] rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      6×10 (60)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRegenerateSeats(8, 12)}
                      className="px-3 py-2 min-h-[38px] rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      8×12 (96)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRegenerateSeats(10, 14)}
                      className="px-3 py-2 min-h-[38px] rounded-button bg-[var(--surface-elevated)] hover:bg-[var(--surface-card)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      10×14 (140)
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: EVENTS & MOVIES */}
        {activeTab === 'events' && (
          <div className="space-y-5 sm:space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                  Events & Movies Catalogue
                </h3>
                <p className="font-serif-editorial text-[13px] text-[var(--text-muted)]">
                  Add blockbuster films, music tours, comedy standups, or indie labs.
                </p>
              </div>
              <div className="flex items-center flex-wrap gap-2.5">
                <div className="relative flex-1 sm:flex-initial min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter events..."
                    className="w-full sm:w-48 pl-9 pr-3 py-2 min-h-[40px] rounded-input bg-[var(--surface-card)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddEventModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs transition-all cursor-pointer shadow-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Event</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {filteredEvents.map((event) => (
                <div
                  key={event._id}
                  className="rounded-card isolate bg-[var(--surface-card)] border border-[var(--border-subtle)] overflow-hidden flex flex-col justify-between shadow-lg hover:border-[var(--brand-orange)]/40 transition-all group"
                >
                  <div className="relative aspect-[16/9] rounded-t-card overflow-hidden bg-slate-900">
                    <img
                      src={event.bannerUrl || event.posterUrl}
                      alt={event.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-badge bg-black/75 backdrop-blur-md text-[10px] font-mono font-medium uppercase tracking-[0.08em] text-[var(--brand-orange)] border border-[var(--brand-orange)]/30">
                        {event.category}
                      </span>
                      <span className="px-2 py-0.5 rounded-badge bg-black/75 backdrop-blur-md text-[10px] font-mono text-white border border-white/20">
                        {event.ageRating}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-1">
                      <h4 className="font-display font-medium text-base tracking-[-0.01em] text-[var(--text-primary)] line-clamp-1">
                        {event.title}
                      </h4>
                      <p className="text-xs leading-relaxed text-[var(--text-muted)] line-clamp-2">
                        {event.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
                      <div className="text-[10px] font-mono tabular-nums text-[var(--text-muted)] truncate">
                        {event.duration} mins • {event.language}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(event._id, event.title)}
                        aria-label={`Delete ${event.title}`}
                        className="w-8 h-8 shrink-0 flex items-center justify-center text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 rounded-button transition-colors cursor-pointer"
                        title="Delete Event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: SHOWS & SCHEDULES */}
        {activeTab === 'shows' && (
          <div className="space-y-5 sm:space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                  Shows & Showtime Scheduling
                </h3>
                <p className="font-serif-editorial text-[13px] text-[var(--text-muted)]">
                  Link an Event with a Venue Hall, date & time, format, and ticket price.
                </p>
              </div>
              <div className="flex items-center flex-wrap gap-2.5">
                <div className="relative flex-1 sm:flex-initial min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter shows..."
                    className="w-full sm:w-48 pl-9 pr-3 py-2 min-h-[40px] rounded-input bg-[var(--surface-card)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddShowModal(true)}
                  className="flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-button bg-[var(--brand-orange)] hover:bg-[var(--brand-orange-hover)] text-black type-button text-xs transition-all cursor-pointer shadow-lg"
                >
                  <Plus className="w-4 h-4" />
                  <span>Schedule Show</span>
                </button>
              </div>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {filteredShows.map((show) => {
                const event = events.find((e) => e._id === show.eventId);
                const hall = halls.find((h) => h._id === show.hallId);
                const venue = hall ? venues.find((v) => v._id === hall.venueId) : null;

                return (
                  <div
                    key={show._id}
                    className="p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-display font-medium text-sm text-[var(--text-primary)] truncate">
                          {event?.title || 'Unknown Event'}
                        </h4>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {venue?.name || 'Venue'} · <span className="font-mono text-[11px] text-[var(--text-muted)]">{hall?.name || 'Hall'}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteShow(show._id)}
                        aria-label="Delete show"
                        className="w-8 h-8 shrink-0 flex items-center justify-center text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 rounded-button transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)] text-xs font-mono tabular-nums">
                      <span className="text-[var(--text-secondary)]">
                        {new Date(show.startTime).toLocaleString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-badge bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[10px] text-[var(--brand-orange)]">
                          {show.format || 'Standard 2D'}
                        </span>
                        <span className="font-medium text-emerald-400">₹{show.price}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tablet & Desktop Table (md and up) */}
            <div className="hidden md:block rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] overflow-hidden shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--surface-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-mono font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    <tr>
                      <th className="p-4">Event Title</th>
                      <th className="p-4">Venue & Hall</th>
                      <th className="p-4">Date & Time</th>
                      <th className="p-4">Format</th>
                      <th className="p-4">Base Price</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-normal">
                    {filteredShows.map((show) => {
                      const event = events.find((e) => e._id === show.eventId);
                      const hall = halls.find((h) => h._id === show.hallId);
                      const venue = hall ? venues.find((v) => v._id === hall.venueId) : null;

                      return (
                        <tr key={show._id} className="hover:bg-[var(--surface-elevated)] transition-colors">
                          <td className="p-4 font-medium text-[var(--text-primary)]">
                            {event?.title || 'Unknown Event'}
                          </td>
                          <td className="p-4 text-[var(--text-secondary)]">
                            <div>{venue?.name || 'Venue'}</div>
                            <div className="text-[10px] text-[var(--text-muted)] font-mono">{hall?.name || 'Hall'}</div>
                          </td>
                          <td className="p-4 font-mono tabular-nums text-[var(--text-secondary)] whitespace-nowrap">
                            {new Date(show.startTime).toLocaleString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-badge bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[10px] font-mono font-medium text-[var(--brand-orange)]">
                              {show.format || 'Standard 2D'}
                            </span>
                          </td>
                          <td className="p-4 font-mono font-medium tabular-nums text-emerald-400 whitespace-nowrap">
                            ₹{show.price}
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-badge bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[9px] font-mono uppercase tracking-[0.08em] font-medium">
                              {show.status}
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteShow(show._id)}
                              aria-label="Delete show"
                              className="p-1.5 text-[var(--text-muted)] hover:text-red-400 hover:bg-red-500/10 rounded-button transition-colors cursor-pointer"
                              title="Delete Show"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: BOOKINGS & REVENUE AUDIT */}
        {activeTab === 'bookings' && (
          <div className="space-y-5 sm:space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                  Bookings & Payment Transactions
                </h3>
                <p className="font-serif-editorial text-[13px] text-[var(--text-muted)]">
                  Live reservations generated by users, with transaction references matching the logical schema.
                </p>
              </div>
              <div className="relative w-full md:w-56">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search ref, user, seats..."
                  className="w-full pl-9 pr-3 py-2 min-h-[40px] rounded-input bg-[var(--surface-card)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-orange)]"
                />
              </div>
            </div>

            {/* Mobile Card List (< md) */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {filteredBookings.map((booking) => {
                const user = allUsers.find((u) => u._id === booking.userId);
                const payment = payments.find((p) => p.bookingId === booking._id);

                return (
                  <div
                    key={booking._id}
                    className="p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono font-medium text-xs text-[var(--brand-orange)] tabular-nums">
                          #{booking._id.slice(-8).toUpperCase()}
                        </span>
                        <div className="font-medium text-sm text-[var(--text-primary)] truncate">
                          {user?.fullName || 'Guest User'}
                        </div>
                        {user?.email && (
                          <div className="text-[11px] text-[var(--text-muted)] font-mono break-all">
                            {user.email}
                          </div>
                        )}
                      </div>
                      <span className="font-mono font-semibold text-sm text-emerald-400 tabular-nums shrink-0">
                        ₹{booking.totalAmount.toLocaleString()}
                      </span>
                    </div>

                    <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)] text-[11px] font-mono tabular-nums">
                      <span className="text-[var(--text-secondary)]">
                        Seats: {booking.seatLabels && booking.seatLabels.length > 0 ? booking.seatLabels.join(', ') : 'F12, F13'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-badge bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[10px] uppercase text-sky-400">
                          {payment?.method || 'UPI'}
                        </span>
                        <span className="px-2 py-0.5 rounded-badge bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[9px] uppercase">
                          {booking.status}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Tablet & Desktop Table (md and up) */}
            <div className="hidden md:block rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] overflow-hidden shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--surface-elevated)] border-b border-[var(--border-subtle)] text-[10px] font-mono font-medium uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    <tr>
                      <th className="p-4">Booking Ref</th>
                      <th className="p-4">User</th>
                      <th className="p-4">Seats Reserved</th>
                      <th className="p-4">Total Amount</th>
                      <th className="p-4">Payment Method</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Booked At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] font-normal">
                    {filteredBookings.map((booking) => {
                      const user = allUsers.find((u) => u._id === booking.userId);
                      const payment = payments.find((p) => p.bookingId === booking._id);

                      return (
                        <tr key={booking._id} className="hover:bg-[var(--surface-elevated)] transition-colors">
                          <td className="p-4 font-mono font-medium tabular-nums text-[var(--brand-orange)] whitespace-nowrap">
                            {booking._id.slice(-8).toUpperCase()}
                          </td>
                          <td className="p-4 text-[var(--text-primary)]">
                            <div className="font-medium">{user?.fullName || 'Guest User'}</div>
                            <div className="text-[10px] text-[var(--text-muted)] font-mono">{user?.email}</div>
                          </td>
                          <td className="p-4 font-mono tabular-nums">
                            {booking.seatLabels && booking.seatLabels.length > 0
                              ? booking.seatLabels.join(', ')
                              : 'F12, F13'}
                          </td>
                          <td className="p-4 font-mono font-medium tabular-nums text-emerald-400 whitespace-nowrap">
                            ₹{booking.totalAmount.toLocaleString()}
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-badge bg-[var(--surface-elevated)] border border-[var(--border-subtle)] text-[10px] font-mono uppercase tracking-[0.08em] text-sky-400">
                              {payment?.method || 'UPI'}
                            </span>
                          </td>
                          <td className="p-4 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-badge bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[9px] font-mono uppercase tracking-[0.08em] font-medium">
                              {booking.status}
                            </span>
                          </td>
                          <td className="p-4 font-mono tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                            {new Date(booking.bookedAt).toLocaleString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: DATABASE SCHEMA INSPECTOR */}
        {activeTab === 'schema' && (
          <div className="space-y-5 sm:space-y-6">
            <div>
              <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)]">
                B. Logical Database Schema Implementation
              </h3>
              <p className="font-serif-editorial text-[13px] text-[var(--text-muted)]">
                All 10 tables from the uploaded architectural schema diagram are fully wired into CineStore.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { name: 'VENUE', fields: ['_id (PK)', 'name', 'city', 'address', 'description', 'status'], count: venues.length },
                { name: 'HALL', fields: ['_id (PK)', 'venueId (FK)', 'name', 'totalRows', 'seatsPerRow', 'capacity'], count: halls.length },
                { name: 'SEAT', fields: ['_id (PK)', 'hallId (FK)', 'rowLabel', 'seatNumber', 'seatType'], count: seats.length },
                { name: 'EVENT', fields: ['_id (PK)', 'title', 'category', 'description', 'duration', 'language', 'posterUrl', 'bannerUrl', 'ageRating', 'status', 'createdAt'], count: events.length },
                { name: 'SHOW', fields: ['_id (PK)', 'eventId (FK)', 'hallId (FK)', 'startTime', 'endTime', 'price', 'status'], count: shows.length },
                { name: 'SHOW_INVENTORY', fields: ['_id (PK)', 'showId (FK)', 'seatId (FK)', 'status', 'holdUntil', 'version'], count: 'Live on booking' },
                { name: 'USER', fields: ['_id (PK)', 'fullName', 'email (UK)', 'passwordHash', 'role', 'phone', 'createdAt', 'updatedAt'], count: allUsers.length },
                { name: 'BOOKING', fields: ['_id (PK)', 'userId (FK)', 'showId (FK)', 'totalAmount', 'status', 'bookedAt'], count: bookings.length },
                { name: 'BOOKING_SEAT', fields: ['_id (PK)', 'bookingId (FK)', 'inventoryId (FK)'], count: bookings.length * 2 },
                { name: 'PAYMENT', fields: ['_id (PK)', 'bookingId (FK)', 'amount', 'method', 'status', 'transactionReference', 'paidAt'], count: payments.length }
              ].map((tbl) => (
                <div key={tbl.name} className="p-4 rounded-card bg-[var(--surface-card)] border border-[var(--border-subtle)] space-y-2">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                    <span className="font-mono font-medium tracking-[0.06em] text-xs text-[var(--brand-orange)]">
                      {tbl.name}
                    </span>
                    <span className="text-[10px] font-mono tabular-nums text-[var(--text-muted)]">
                      {tbl.count} records
                    </span>
                  </div>
                  <ul className="text-[11px] font-mono text-[var(--text-secondary)] space-y-0.5">
                    {tbl.fields.map((f) => (
                      <li key={f} className="truncate">• {f}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: TMDB METADATA & ENRICHMENT STUDIO */}
        {activeTab === 'metadata' && <AdminMetadataPanel onNotify={showNotify} />}
      </div>

      {/* IN-APP CONFIRMATION DIALOG (Replaces window.confirm) */}
      {confirmDialog && (
        <div
          onClick={() => setConfirmDialog(null)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-label={confirmDialog.title}
            className="w-full sm:max-w-sm rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border border-[var(--border-strong)] p-5 sm:p-6 pb-safe space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-medium text-lg text-[var(--text-primary)] flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
                <span>{confirmDialog.title}</span>
              </h3>
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                aria-label="Close confirmation"
                className="w-9 h-9 rounded-circle bg-[var(--surface-elevated)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{confirmDialog.message}</p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setConfirmDialog(null)}
                className="px-4 py-2.5 min-h-[42px] rounded-button type-button text-xs text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  action();
                }}
                className="px-5 py-2.5 min-h-[42px] rounded-button bg-red-500 hover:bg-red-400 text-white type-button text-xs cursor-pointer"
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: ADD VENUE */}
      {showAddVenueModal && (
        <div
          onClick={() => setShowAddVenueModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Add New Venue"
            className="w-full sm:max-w-lg rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border border-[var(--border-strong)] p-5 sm:p-6 pb-safe space-y-5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)] flex items-center gap-2">
                <Building2 className="w-5 h-5 text-[var(--brand-orange)]" /> Add New Venue
              </h3>
              <button
                type="button"
                onClick={() => setShowAddVenueModal(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-circle bg-[var(--surface-elevated)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateVenue} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Venue Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cinepolis Luxury Palms"
                  value={newVenue.name}
                  onChange={(e) => setNewVenue({ ...newVenue, name: e.target.value })}
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">State / Region (India)</label>
                  <select
                    value={newVenue.city}
                    onChange={(e) => setNewVenue({ ...newVenue, city: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                  >
                    {CITIES.map((c) => (
                      <option key={c.name} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Operational Status</label>
                  <select
                    value={newVenue.status}
                    onChange={(e) => setNewVenue({ ...newVenue, status: e.target.value as any })}
                    className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                  >
                    <option value="active">Active</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Full Physical Address</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Phoenix Mall, Level 3, Whitefield, Bengaluru"
                  value={newVenue.address}
                  onChange={(e) => setNewVenue({ ...newVenue, address: e.target.value })}
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief overview of amenities..."
                  value={newVenue.description}
                  onChange={(e) => setNewVenue({ ...newVenue, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowAddVenueModal(false)}
                  className="px-4 py-2.5 min-h-[42px] rounded-button type-button text-xs text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[42px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs cursor-pointer"
                >
                  Create Venue
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD HALL */}
      {showAddHallModal && (
        <div
          onClick={() => setShowAddHallModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Add Hall to Venue"
            className="w-full sm:max-w-md rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border border-[var(--border-strong)] p-5 sm:p-6 pb-safe space-y-5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)] flex items-center gap-2">
                <Layers className="w-5 h-5 text-sky-400" /> Add Hall to Venue
              </h3>
              <button
                type="button"
                onClick={() => setShowAddHallModal(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-circle bg-[var(--surface-elevated)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateHall} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Target Venue</label>
                <select
                  value={newHall.venueId}
                  onChange={(e) => setNewHall({ ...newHall, venueId: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                >
                  {venues.map((v) => (
                    <option key={v._id} value={v._id}>{v.name} ({v.city})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Hall / Screen Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Screen 3 (Dolby Atmos)"
                  value={newHall.name}
                  onChange={(e) => setNewHall({ ...newHall, name: e.target.value })}
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Total Rows (A-Z)</label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={newHall.totalRows}
                    onChange={(e) => setNewHall({ ...newHall, totalRows: Number(e.target.value) })}
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] font-mono tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Seats per Row</label>
                  <input
                    type="number"
                    min={4}
                    max={30}
                    value={newHall.seatsPerRow}
                    onChange={(e) => setNewHall({ ...newHall, seatsPerRow: Number(e.target.value) })}
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] font-mono tabular-nums"
                  />
                </div>
              </div>

              <p className="font-serif-editorial text-xs text-[var(--text-muted)]">
                * CineStore will automatically generate {newHall.totalRows * newHall.seatsPerRow} seats for this hall.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowAddHallModal(false)}
                  className="px-4 py-2.5 min-h-[42px] rounded-button type-button text-xs text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[42px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs cursor-pointer"
                >
                  Add Hall & Generate Seats
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ADD EVENT */}
      {showAddEventModal && (
        <div
          onClick={() => setShowAddEventModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Publish New Event or Movie"
            className="w-full sm:max-w-lg rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border border-[var(--border-strong)] p-5 sm:p-6 pb-safe space-y-5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)] flex items-center gap-2">
                <Film className="w-5 h-5 text-[var(--brand-orange)]" /> Publish New Event / Movie
              </h3>
              <button
                type="button"
                onClick={() => setShowAddEventModal(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-circle bg-[var(--surface-elevated)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Avatar: Fire and Ash"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Category</label>
                  <select
                    value={newEvent.category}
                    onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value as any })}
                    className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                  >
                    <option value="movies">Movies</option>
                    <option value="concerts">Concerts</option>
                    <option value="comedy">Standup Comedy</option>
                    <option value="theatre">Theatre</option>
                    <option value="experiences">Experiences</option>
                    <option value="workshops">Workshops</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Age Rating</label>
                  <select
                    value={newEvent.ageRating}
                    onChange={(e) => setNewEvent({ ...newEvent, ageRating: e.target.value as any })}
                    className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                  >
                    <option value="U">U (Universal)</option>
                    <option value="UA">UA</option>
                    <option value="UA 16+">UA 16+</option>
                    <option value="A">A (18+)</option>
                    <option value="All Ages">All Ages</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Duration (Minutes)</label>
                  <input
                    type="number"
                    min={30}
                    max={360}
                    value={newEvent.duration}
                    onChange={(e) => setNewEvent({ ...newEvent, duration: Number(e.target.value) })}
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] font-mono tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Languages</label>
                  <input
                    type="text"
                    value={newEvent.language}
                    onChange={(e) => setNewEvent({ ...newEvent, language: e.target.value })}
                    className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Poster Image URL</label>
                <input
                  type="url"
                  required
                  value={newEvent.posterUrl}
                  onChange={(e) => setNewEvent({ ...newEvent, posterUrl: e.target.value })}
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Backdrop Banner URL</label>
                <input
                  type="url"
                  required
                  value={newEvent.bannerUrl}
                  onChange={(e) => setNewEvent({ ...newEvent, bannerUrl: e.target.value })}
                  className="w-full min-h-[42px] px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Synopsis</label>
                <textarea
                  rows={2}
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  placeholder="Plot summary or concert tour highlight..."
                  className="w-full px-4 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowAddEventModal(false)}
                  className="px-4 py-2.5 min-h-[42px] rounded-button type-button text-xs text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[42px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs cursor-pointer"
                >
                  Publish Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: ADD SHOW */}
      {showAddShowModal && (
        <div
          onClick={() => setShowAddShowModal(false)}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Schedule Showtime"
            className="w-full sm:max-w-md rounded-t-modal sm:rounded-modal bg-[var(--surface-card)] border border-[var(--border-strong)] p-5 sm:p-6 pb-safe space-y-5 max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display font-medium text-lg tracking-[-0.015em] text-[var(--text-primary)] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-400" /> Schedule Showtime
              </h3>
              <button
                type="button"
                onClick={() => setShowAddShowModal(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-circle bg-[var(--surface-elevated)] flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateShow} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Select Event</label>
                <select
                  value={newShow.eventId}
                  onChange={(e) => setNewShow({ ...newShow, eventId: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                >
                  {events.map((ev) => (
                    <option key={ev._id} value={ev._id}>{ev.title}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Select Venue & Hall</label>
                <select
                  value={newShow.hallId}
                  onChange={(e) => setNewShow({ ...newShow, hallId: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                >
                  {halls.map((h) => {
                    const venue = venues.find((v) => v._id === h.venueId);
                    return (
                      <option key={h._id} value={h._id}>
                        {h.name} @ {venue?.name || 'Venue'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Start Time</label>
                  <input
                    type="datetime-local"
                    value={newShow.startTime}
                    onChange={(e) => setNewShow({ ...newShow, startTime: e.target.value })}
                    className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] font-mono tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Base Price (₹)</label>
                  <input
                    type="number"
                    min={50}
                    max={10000}
                    value={newShow.price}
                    onChange={(e) => setNewShow({ ...newShow, price: Number(e.target.value) })}
                    className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)] font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-[var(--text-secondary)]">Exhibition Format</label>
                <select
                  value={newShow.format}
                  onChange={(e) => setNewShow({ ...newShow, format: e.target.value })}
                  className="w-full min-h-[42px] px-3 py-2.5 rounded-input bg-[var(--bg-primary)] border border-[var(--border-subtle)] text-sm sm:text-xs text-[var(--text-primary)]"
                >
                  <option value="IMAX 3D">Laser IMAX 3D</option>
                  <option value="Dolby Atmos">Dolby Atmos 7.1</option>
                  <option value="ScreenX">ScreenX 270°</option>
                  <option value="4DX">4DX Motion</option>
                  <option value="Standard 2D">Standard 2D</option>
                  <option value="Live Stadium Tour">Live Stadium Tour</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setShowAddShowModal(false)}
                  className="px-4 py-2.5 min-h-[42px] rounded-button type-button text-xs text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[42px] rounded-button bg-[var(--brand-orange)] text-black type-button text-xs cursor-pointer"
                >
                  Schedule Show
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
