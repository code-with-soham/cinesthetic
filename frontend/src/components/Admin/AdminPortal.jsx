import { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useBooking } from '../../context/BookingContext.jsx';
import { bookingService } from '../../services/bookingService.js';
import { adminService } from '../../services/adminService.js';
import { CITIES, DEFAULT_STATE } from '../../data/mockData.js';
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
  Sparkles,
  Loader2,
} from 'lucide-react';
import { AdminMetadataPanel } from './AdminMetadataPanel.jsx';
import { metadataClient } from '../../services/metadataClient.js';

import { Simulator } from './Simulator.jsx';
import { Activity } from 'lucide-react';

export const AdminPortal = ({ initialTab = 'venues' }) => {
  const { currentUser, isAdmin, logout, openAuthModal, ensureAdminSession } = useAuth();
  const {
    setViewState,
    movies,
    refreshCatalog,
    applyTmdbEnrichment,
    markMovieNeedsReview,
  } = useBooking();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [searchTerm, setSearchTerm] = useState('');
  const [loadingData, setLoadingData] = useState(false);

  const [venues, setVenues] = useState([]);
  const [halls, setHalls] = useState([]);
  const [seats, setSeats] = useState([]);
  const [events, setEvents] = useState([]);
  const [shows, setShows] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [allUsers, setAllUsers] = useState([]);

  const [selectedHallId, setSelectedHallId] = useState('');
  const [showAddVenueModal, setShowAddVenueModal] = useState(false);
  const [showAddHallModal, setShowAddHallModal] = useState(false);
  const [showAddEventModal, setShowAddEventModal] = useState(false);
  const [showAddShowModal, setShowAddShowModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [notification, setNotification] = useState(null);

  const [newVenue, setNewVenue] = useState({
    name: '',
    city: DEFAULT_STATE,
    address: '',
    description: '',
  });

  const [newHall, setNewHall] = useState({
    venueId: '',
    name: '',
    totalRows: 8,
    seatsPerRow: 12,
  });

  const [newEvent, setNewEvent] = useState({
    title: '',
    category: 'movies',
    description: '',
    duration: 150,
    language: 'Hindi, English',
    city: DEFAULT_STATE,
    organizer: '',
    hostname: 'Venue to be announced',
    posterUrl: '',
    bannerUrl: '',
    ageRestriction: 'All ages',
    status: 'active',
  });

  const [newShow, setNewShow] = useState({
    eventId: '',
    hallId: '',
    startTime: '',
    price: 450,
    format: 'Standard 2D',
  });

  const showNotify = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3500);
  };

  const refreshData = async () => {
    setLoadingData(true);
    try {
      const [v, h, e, s, b, p, u] = await Promise.all([
        adminService.getVenues(),
        adminService.getHalls(),
        adminService.getEvents(),
        adminService.getShows(),
        adminService.getAllBookings(),
        adminService.getAllPayments(),
        adminService.getAllUsers(),
      ]);
      setVenues(v);
      setHalls(h);
      setEvents(e);
      setShows(s);
      setBookings(b);
      setPayments(p);
      setAllUsers(u);

      if (!selectedHallId && h.length > 0) {
        setSelectedHallId(h[0]._id);
      }
      if (!v.some(item => item._id === newHall.venueId) && v.length > 0) {
        setNewHall((prev) => ({ ...prev, venueId: v[0]._id }));
      }
      if (!e.some(item => item._id === newShow.eventId) && e.length > 0) {
        setNewShow((prev) => ({ ...prev, eventId: e[0]._id }));
      }
      if (!newShow.hallId && h.length > 0) {
        setNewShow((prev) => ({ ...prev, hallId: h[0]._id }));
      }
    } catch (err) {
      showNotify('error', err.message || 'Could not load admin data.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void refreshData();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!selectedHallId || !isAdmin) return;
    adminService
      .getHallSeats(selectedHallId)
      .then((list) => setSeats(Array.isArray(list) ? list : []))
      .catch(() => setSeats([]));
  }, [selectedHallId, isAdmin]);

  useEffect(() => {
    setSearchTerm('');
  }, [activeTab]);

  useEffect(() => {
    const anyModalOpen =
      showAddVenueModal || showAddHallModal || showAddEventModal || showAddShowModal || Boolean(confirmDialog);
    if (!anyModalOpen) return;

    const onKeyDown = (e) => {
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

  const handleCreateVenue = async (e) => {
    e.preventDefault();
    if (!newVenue.name.trim() || !newVenue.address.trim()) {
      showNotify('error', 'Please fill in Venue Name and Address.');
      return;
    }
    try {
      const menu = (newVenue.menuText || '').split(/\r?\n/).filter(line => line.trim()).map((line, index) => {
        const match = line.trim().match(/^(.+?)\s*\|\s*(\d+)$/);
        if (!match || !match[1].trim() || Number(match[2]) < 1 || Number(match[2]) > 10000) {
          throw new Error('Enter one item per line with a name, a | separator and a whole rupee price.');
        }
        return { id: 'item-' + index, name: match[1].trim(), price: Number(match[2]) };
      });
      const created = await adminService.createVenue({
        menu,
        name: newVenue.name.trim(),
        city: newVenue.city,
        address: newVenue.address.trim(),
        description: newVenue.description.trim() || newVenue.address.trim(),
      });
      await Promise.all([refreshData(), refreshCatalog()]);
      setNewHall(prev => ({ ...prev, venueId: created._id }));
      setShowAddVenueModal(false);
      setNewVenue({ name: '', city: DEFAULT_STATE, address: '', description: '' });
      showNotify('success', `Venue "${created?.name || newVenue.name}" created in MongoDB!`);
    } catch (err) {
      showNotify('error', err?.message || 'Failed to create venue.');
    }
  };

  const handleDeleteVenue = (id, name) => {
    setConfirmDialog({
      title: 'Delete Venue',
      message: `Are you sure you want to delete "${name}"? Venues with halls cannot be deleted.`,
      confirmLabel: 'Delete Venue',
      onConfirm: async () => {
        try {
          await adminService.deleteVenue(id);
          await Promise.all([refreshData(), refreshCatalog()]);
          showNotify('success', `Venue "${name}" removed.`);
        } catch (err) {
          showNotify('error', err?.message || 'Failed to delete venue.');
        }
      },
    });
  };

  const handleCreateHall = async (e) => {
    e.preventDefault();
    if (!newHall.venueId || !newHall.name.trim()) {
      showNotify('error', 'Please select a venue and enter a hall name.');
      return;
    }
    try {
      const created = await adminService.createHall(newHall.venueId, {
        name: newHall.name.trim(),
        totalRows: Number(newHall.totalRows) || 8,
        seatsPerRow: Number(newHall.seatsPerRow) || 12,
      });
      if (created?._id) {
        await adminService.generateHallSeats(created._id, ['A', 'B']);
        setSelectedHallId(created._id);
        setNewShow(prev => ({ ...prev, hallId: created._id }));
      }
      await Promise.all([refreshData(), refreshCatalog()]);
      setShowAddHallModal(false);
      setNewHall({ venueId: venues[0]?._id || '', name: '', totalRows: 8, seatsPerRow: 12 });
      showNotify('success', `Hall "${created?.name || newHall.name}" created & seats generated!`);
    } catch (err) {
      showNotify('error', err?.message || 'Failed to create hall.');
    }
  };

  const handleGenerateHallSeats = async (premiumRows = ['A', 'B']) => {
    if (!selectedHallId) return;
    try {
      const generated = await adminService.generateHallSeats(selectedHallId, premiumRows);
      setSeats(generated);
      showNotify('success', `Generated ${generated.length} seats in backend for this hall.`);
    } catch (err) {
      showNotify('error', err?.message || 'Unable to generate seats (seats may already exist).');
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    if (!newEvent.title.trim()) {
      showNotify('error', 'Event title is required.');
      return;
    }
    try {
      const created = await adminService.createEvent({
        title: newEvent.title.trim(),
        category: newEvent.category,
        dateLocation: 'Schedule pending',
        languages: newEvent.language.split(',').map(s => s.trim()).filter(Boolean),
        backdropUrl: newEvent.bannerUrl || newEvent.posterUrl,
        city: newEvent.city,
        duration: Number(newEvent.duration) || 120,
        language: newEvent.language.trim() || 'English',
        organizer: newEvent.organizer.trim() || 'CINESTHETIC',
        hostname: newEvent.hostname.trim() || 'CINESTHETIC Arena',
        description: newEvent.description.trim() || 'Premier entertainment experience.',
        image: [newEvent.posterUrl, newEvent.bannerUrl].filter(Boolean),
        posterUrl: newEvent.posterUrl,
        ageRestriction: newEvent.ageRestriction,
        status: newEvent.status,
      });

      await Promise.all([refreshData(), refreshCatalog()]);
      setShowAddEventModal(false);

      setNewShow(prev => ({ ...prev, eventId: created._id, format: newEvent.category === 'movies' ? 'Standard 2D' : 'Live Stadium Tour' }));
      if (created && newEvent.category === 'movies') {
        void (async () => {
          try {
            const status = await metadataClient.getStatus();
            if (!status.configured) return;
            const token = await ensureAdminSession();
            if (!token) return;
            const match = await metadataClient.matchMovie({ title: created.title }, token);
            if (match.status === 'auto_matched' && match.bestMatch) {
              const details = await metadataClient.getMovieDetails(match.bestMatch.candidate.tmdbId);
              applyTmdbEnrichment(String(created._id), details.movie, match.bestMatch.score);
              showNotify('success', `Auto-enriched "${created.title}" from TMDB!`);
            } else if (match.status === 'needs_confirmation') {
              markMovieNeedsReview(String(created._id), 'Multiple TMDB candidates found — confirm match in TMDB tab.');
            }
          } catch {
            // Optional TMDB auto-enrichment failure does not block event publish
          }
        })();
      }

      setNewEvent({
        title: '',
        category: 'movies',
        description: '',
        duration: 150,
        language: 'Hindi, English',
        city: DEFAULT_STATE,
        organizer: '',
        hostname: 'Venue to be announced',
        posterUrl: '',
        bannerUrl: '',
        ageRestriction: 'All ages',
        status: 'active',
      });
      showNotify('success', `Published "${created?.title || 'Event'}" successfully!`);
    } catch (err) {
      showNotify('error', err?.message || 'Failed to create event.');
    }
  };

  const handleDeleteEvent = (id, title) => {
    setConfirmDialog({
      title: 'Delete Event',
      message: `Are you sure you want to remove "${title}" from the catalogue?`,
      confirmLabel: 'Delete Event',
      onConfirm: async () => {
        try {
          await adminService.deleteEvent(id);
          await Promise.all([refreshData(), refreshCatalog()]);
          showNotify('success', `Event "${title}" deleted.`);
        } catch (err) {
          showNotify('error', err?.message || 'Failed to delete event.');
        }
      },
    });
  };

  const handleCreateShow = async (e) => {
    e.preventDefault();
    if (!newShow.eventId || !newShow.hallId) {
      showNotify('error', 'Select both an Event and Hall.');
      return;
    }
    try {
      const selectedEv = events.find((ev) => String(ev._id) === String(newShow.eventId));
      const durationMinutes = Number(selectedEv?.duration || newShow.duration);
      const startDt = new Date(newShow.startTime);
      if (!(startDt > new Date())) throw new Error('Select a future showtime.');
      const endDt = new Date(startDt.getTime() + durationMinutes * 60 * 1000);

      const created = await adminService.createShow({
        eventId: newShow.eventId,
        hallId: newShow.hallId,
        startTime: startDt.toISOString(),
        endTime: endDt.toISOString(),
        price: Number(newShow.price) || 350,
        format: newShow.format,
      });

      if (created?._id) {
        try {
          await adminService.generateShowInventory(created._id);
        } catch (error) {
          await adminService.cancelShow(created._id);
          await Promise.all([refreshData(), refreshCatalog()]);
          throw new Error('Show cancelled because inventory generation failed. ' + error.message);
        }
      }

      await Promise.all([refreshData(), refreshCatalog()]);
      setShowAddShowModal(false);
      showNotify('success', `Show scheduled & live seat inventory initialized (₹${created?.price || newShow.price})!`);
    } catch (err) {
      showNotify('error', err?.message || 'Failed to schedule show.');
    }
  };

  const handleCancelShow = (id) => {
    setConfirmDialog({
      title: 'Cancel Scheduled Show',
      message: 'Are you sure you want to cancel this scheduled showtime?',
      confirmLabel: 'Cancel Show',
      onConfirm: async () => {
        try {
          await adminService.cancelShow(id);
          await Promise.all([refreshData(), refreshCatalog()]);
          showNotify('success', 'Show cancelled.');
        } catch (err) {
          showNotify('error', err?.message || 'Failed to cancel show.');
        }
      },
    });
  };

  const currentHall = halls.find((h) => String(h._id) === String(selectedHallId));
  const totalRevenue = bookings.filter(b => b.status === 'confirmed').reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
  const normalizedQuery = searchTerm.trim().toLowerCase();

  const filteredVenues = useMemo(() => {
    if (!normalizedQuery) return venues;
    return venues.filter(
      (v) =>
        (v.name || '').toLowerCase().includes(normalizedQuery) ||
        (v.city || '').toLowerCase().includes(normalizedQuery) ||
        (v.address || '').toLowerCase().includes(normalizedQuery)
    );
  }, [venues, normalizedQuery]);

  const filteredEvents = useMemo(() => {
    if (!normalizedQuery) return events;
    return events.filter(
      (ev) =>
        (ev.title || '').toLowerCase().includes(normalizedQuery) ||
        (ev.category || '').toLowerCase().includes(normalizedQuery) ||
        (ev.language || '').toLowerCase().includes(normalizedQuery)
    );
  }, [events, normalizedQuery]);

  const filteredShows = useMemo(() => {
    if (!normalizedQuery) return shows;
    return shows.filter((show) => {
      const ev = typeof show.eventId === 'object' ? show.eventId : events.find((e) => e._id === show.eventId);
      const h = typeof show.hallId === 'object' ? show.hallId : halls.find((x) => x._id === show.hallId);
      return (
        (ev?.title || '').toLowerCase().includes(normalizedQuery) ||
        (h?.name || '').toLowerCase().includes(normalizedQuery) ||
        (show.format || '').toLowerCase().includes(normalizedQuery)
      );
    });
  }, [shows, events, halls, normalizedQuery]);

  const filteredBookings = useMemo(() => {
    if (!normalizedQuery) return bookings;
    return bookings.filter((booking) => {
      const userObj = typeof booking.userId === 'object' ? booking.userId : allUsers.find((u) => u._id === booking.userId);
      return (
        (booking.bookingRef || '').toLowerCase().includes(normalizedQuery) ||
        (booking.eventTitle || '').toLowerCase().includes(normalizedQuery) ||
        String(booking._id || '').toLowerCase().includes(normalizedQuery) ||
        (userObj?.fullName || '').toLowerCase().includes(normalizedQuery) ||
        (userObj?.email || '').toLowerCase().includes(normalizedQuery) ||
        (booking.seatLabels || []).join(' ').toLowerCase().includes(normalizedQuery)
      );
    });
  }, [bookings, allUsers, normalizedQuery]);

  if (!isAdmin) {
    return (
      <div className="cine-admin-page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="cine-container" style={{ maxWidth: '32rem' }}>
          <div className="cine-card" style={{ padding: '2rem', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="cine-error-icon" style={{ color: 'var(--brand-orange)' }}>
              <Shield size={24} />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <span className="cine-badge cine-badge-amber" style={{ alignSelf: 'center' }}>Protected Portal</span>
              <h1 className="type-section-title">Administrator Sign-In Required</h1>
              <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                Admin Operations Studio is restricted to authorized administrators. Sign in with an administrator account to manage venues, halls, showtimes, bookings, and TMDB metadata.
              </p>
            </div>
            <div className="cine-error-actions">
              <button type="button" onClick={() => openAuthModal('admin')} className="cine-btn cine-btn-primary">
                <Shield size={16} />
                <span>Sign In as Admin</span>
              </button>
              <button type="button" onClick={() => setViewState({ type: 'home' })} className="cine-btn cine-btn-secondary">
                <ArrowLeft size={16} />
                <span>Back to Catalogue</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cine-admin-page">
      {notification && (
        <div
          role="status"
          className={`cine-admin-toast ${
            notification.type === 'success' ? 'cine-admin-toast--success' : 'cine-admin-toast--error'
          }`}
        >
          {notification.type === 'success' ? <Check size={16} /> : <AlertCircle size={16} />}
          <span style={{ flex: 1, minWidth: 0 }}>{notification.message}</span>
        </div>
      )}

      <div className="cine-container" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            borderBottom: '1px solid var(--border-subtle)',
            paddingBottom: '1.375rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: 0 }}>
            <button type="button" onClick={() => setViewState({ type: 'home' })} className="cine-back-link">
              <ArrowLeft size={16} />
              <span>Back to User Catalogue</span>
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: 'var(--radius-button)',
                  backgroundColor: 'rgba(255, 61, 0, 0.15)',
                  border: '1px solid rgba(255, 61, 0, 0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--brand-orange)',
                  flexShrink: 0,
                }}
              >
                <Shield size={20} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <h1 className="type-section-title" style={{ fontWeight: 600 }}>Admin Operations Studio</h1>
                  <span className="cine-badge" style={{ backgroundColor: 'var(--brand-orange)', color: '#000000' }}>
                    RBAC Active
                  </span>
                </div>
                <p className="type-meta" style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  Express + MongoDB API Controller • Signed in as: {currentUser?.fullName || 'Administrator'}
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.625rem' }}>
            <button
              type="button"
              onClick={() => void refreshData()}
              disabled={loadingData}
              className="cine-btn cine-btn-secondary"
              style={{ minHeight: '40px' }}
            >
              {loadingData ? <Loader2 size={14} className="cine-spin" /> : <RefreshCw size={14} />}
              <span>Refresh Data</span>
            </button>
            <button
              type="button"
              onClick={() => {
                logout();
                setViewState({ type: 'home' });
              }}
              className="cine-btn cine-btn-danger"
              style={{ minHeight: '40px' }}
            >
              Sign Out Admin
            </button>
          </div>
        </div>

        <div className="cine-admin-metrics">
          <div className="cine-admin-metric-card">
            <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Building2 size={12} style={{ color: 'var(--brand-orange)' }} /> Venues
            </span>
            <div className="type-meta" style={{ fontSize: '1.25rem', fontWeight: 500, marginTop: '4px' }}>{venues.length}</div>
          </div>

          <div className="cine-admin-metric-card">
            <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Layers size={12} style={{ color: '#38bdf8' }} /> Halls
            </span>
            <div className="type-meta" style={{ fontSize: '1.25rem', fontWeight: 500, marginTop: '4px' }}>{halls.length}</div>
          </div>

          <div className="cine-admin-metric-card">
            <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Film size={12} style={{ color: '#c084fc' }} /> Events
            </span>
            <div className="type-meta" style={{ fontSize: '1.25rem', fontWeight: 500, marginTop: '4px' }}>{events.length}</div>
          </div>

          <div className="cine-admin-metric-card">
            <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Calendar size={12} style={{ color: 'var(--color-emerald-light)' }} /> Shows
            </span>
            <div className="type-meta" style={{ fontSize: '1.25rem', fontWeight: 500, marginTop: '4px' }}>{shows.length}</div>
          </div>

          <div className="cine-admin-metric-card">
            <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Armchair size={12} style={{ color: 'var(--color-amber-light)' }} /> Bookings
            </span>
            <div className="type-meta" style={{ fontSize: '1.25rem', fontWeight: 500, marginTop: '4px' }}>{bookings.length}</div>
          </div>

          <div className="cine-admin-metric-card">
            <span className="type-meta" style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <DollarSign size={12} style={{ color: 'var(--color-emerald-light)' }} /> Revenue
            </span>
            <div className="type-meta" style={{ fontSize: '1.25rem', fontWeight: 500, color: 'var(--color-emerald-light)', marginTop: '4px' }}>
              ₹{totalRevenue.toLocaleString()}
            </div>
          </div>
        </div>

        <div role="tablist" aria-label="Admin sections" className="cine-admin-tabs no-scrollbar">
          {[
            { id: 'venues', label: '1. Venues & Halls', icon: <Building2 size={16} />, count: venues.length },
            { id: 'seats', label: '2. Seat Matrix', icon: <Armchair size={16} /> },
            { id: 'events', label: '3. Events & Movies', icon: <Film size={16} />, count: events.length },
            { id: 'shows', label: '4. Shows', icon: <Calendar size={16} />, count: shows.length },
            { id: 'bookings', label: '5. Bookings', icon: <DollarSign size={16} />, count: bookings.length },
            { id: 'simulator', label: 'Simulator', icon: <Activity size={16} /> },
            { id: 'metadata', label: '6. TMDB Metadata', icon: <Sparkles size={16} />, count: movies.length },
            { id: 'users', label: 'Users', icon: <Shield size={16} />, count: allUsers.length },
            { id: 'schema', label: 'Schema', icon: <Database size={16} /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`cine-admin-tab ${activeTab === t.id ? 'cine-admin-tab--active' : ''}`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.count !== undefined && (
                <span
                  className="type-meta"
                  style={{
                    padding: '1px 6px',
                    borderRadius: '999px',
                    fontSize: '10px',
                    backgroundColor: activeTab === t.id ? '#000000' : 'var(--bg-primary)',
                    color: activeTab === t.id ? '#ffffff' : 'var(--brand-orange)',
                  }}
                >
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* TAB 1: VENUES & HALLS */}
        {activeTab === 'simulator' && <Simulator />}
        {activeTab === 'venues' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.375rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>
                  Venues &amp; Auditorium Halls
                </h3>
                <p className="font-serif-editorial" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Add cinema complexes, stadiums, and concert halls backed by MongoDB.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.625rem' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter venues..."
                    className="cine-input"
                    style={{ paddingLeft: '2.125rem', width: '13rem', minHeight: '40px' }}
                  />
                </div>
                <button type="button" onClick={() => setShowAddHallModal(true)} className="cine-btn cine-btn-secondary" style={{ minHeight: '40px' }}>
                  <Plus size={16} style={{ color: '#38bdf8' }} />
                  <span>Add Hall</span>
                </button>
                <button type="button" onClick={() => setShowAddVenueModal(true)} className="cine-btn cine-btn-primary" style={{ minHeight: '40px' }}>
                  <Plus size={16} />
                  <span>Add Venue</span>
                </button>
              </div>
            </div>

            <div className="cine-admin-grid-2">
              {filteredVenues.map((venue) => {
                const venueHalls = halls.filter((h) => String(h.venueId?._id || h.venueId) === String(venue._id));
                return (
                  <div key={venue._id} className="cine-card" style={{ padding: '1.375rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.75rem' }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <h4 className="font-display" style={{ fontWeight: 500, fontSize: '1rem' }}>{venue.name}</h4>
                          <span className="cine-badge cine-badge-emerald">active</span>
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--brand-orange)', fontWeight: 500, marginTop: '2px' }}>
                          {venue.city}, India
                        </p>
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{venue.address}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteVenue(venue._id, venue.name)}
                        aria-label={`Delete ${venue.name}`}
                        className="cine-btn cine-btn-ghost"
                        style={{ minHeight: '36px', padding: '0.375rem', color: 'var(--text-muted)' }}
                        title="Delete venue"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>

                    <p className="font-serif-editorial" style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {venue.description}
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                      <div className="type-meta" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                        <span>Configured Auditoriums ({venueHalls.length})</span>
                        <button
                          type="button"
                          onClick={() => {
                            setNewHall((prev) => ({ ...prev, venueId: venue._id }));
                            setShowAddHallModal(true);
                          }}
                          style={{ color: 'var(--brand-orange)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '4px', fontFamily: 'var(--font-sans)', textTransform: 'none' }}
                        >
                          <Plus size={12} /> New Hall
                        </button>
                      </div>

                      {venueHalls.length === 0 ? (
                        <p className="font-serif-editorial" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                          No halls added to this venue yet.
                        </p>
                      ) : (
                        <div className="cine-admin-grid-2" style={{ gap: '0.5rem' }}>
                          {venueHalls.map((h) => (
                            <div
                              key={h._id}
                              className="cine-card"
                              style={{ padding: '0.625rem', backgroundColor: 'var(--surface-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', minWidth: 0 }}
                            >
                              <div style={{ minWidth: 0 }}>
                                <div className="cine-truncate" style={{ fontWeight: 500, fontSize: '12px' }}>{h.name}</div>
                                <div className="type-meta" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                                  {h.totalRows}R × {h.seatsPerRow}C • {h.capacity} Seats
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedHallId(h._id);
                                  setActiveTab('seats');
                                }}
                                aria-label={`View seat matrix for ${h.name}`}
                                style={{ padding: '0.375rem', color: 'var(--brand-orange)', cursor: 'pointer' }}
                                title="View Seat Matrix"
                              >
                                <Armchair size={14} />
                              </button>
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

        {/* TAB 2: SEAT MATRIX */}
        {activeTab === 'seats' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.375rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>Auditorium Seat Matrix</h3>
                <p className="font-serif-editorial" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Inspect seat maps stored in MongoDB and initialize hall seating layouts.
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label htmlFor="admin-hall-select" className="type-meta" style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Select Hall:
                </label>
                <select
                  id="admin-hall-select"
                  value={selectedHallId}
                  onChange={(e) => setSelectedHallId(e.target.value)}
                  className="cine-select"
                  style={{ width: 'auto', minWidth: '15rem' }}
                >
                  {halls.map((h) => {
                    const venue = venues.find((v) => String(v._id) === String(h.venueId?._id || h.venueId));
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
              <div className="cine-card" style={{ padding: '1rem 1.25rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Layers size={16} style={{ color: '#38bdf8' }} />
                  <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{currentHall.name}</span>
                  <span className="type-meta" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    ({seats.length} seats in DB · {currentHall.totalRows}×{currentHall.seatsPerRow})
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '12px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '14px', height: '14px', borderRadius: 'var(--radius-badge)', backgroundColor: '#334155', display: 'inline-block' }} /> REGULAR
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ width: '14px', height: '14px', borderRadius: 'var(--radius-badge)', backgroundColor: 'var(--brand-orange)', display: 'inline-block' }} /> PREMIUM
                  </span>
                </div>
              </div>
            )}

            <div className="cine-card" style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              <div style={{ maxWidth: '28rem', marginInline: 'auto', textAlign: 'center', width: '100%' }}>
                <div style={{ height: '6px', borderRadius: '999px', background: 'linear-gradient(to right, transparent, var(--brand-orange), transparent)', marginBottom: '0.5rem' }} />
                <span className="type-meta" style={{ fontSize: '10px', letterSpacing: '0.14em', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Projection Screen / Stage
                </span>
              </div>

              {seats.length === 0 ? (
                <div style={{ textAlign: 'center', paddingBlock: '2.5rem', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No seats generated for this hall yet.</p>
                  {currentHall && (
                    <button type="button" onClick={() => void handleGenerateHallSeats(['A', 'B'])} className="cine-btn cine-btn-primary">
                      Generate Seats ({currentHall.totalRows}×{currentHall.seatsPerRow})
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ overflowX: 'auto', paddingBottom: '0.5rem' }}>
                  <div style={{ width: 'max-content', marginInline: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {Array.from(new Set(seats.map((s) => s.rowLabel))).map((row) => {
                      const rowSeats = seats.filter((s) => s.rowLabel === row).sort((a, b) => a.seatNumber - b.seatNumber);
                      return (
                        <div key={row} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span className="type-meta" style={{ width: '24px', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                            {row}
                          </span>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                            {rowSeats.map((seat) => {
                              const isPrem = String(seat.seatType).toUpperCase() === 'PREMIUM';
                              return (
                                <span
                                  key={seat._id}
                                  className="type-meta"
                                  style={{
                                    width: '30px',
                                    height: '30px',
                                    borderRadius: 'var(--radius-badge)',
                                    fontSize: '10px',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    backgroundColor: isPrem ? 'var(--brand-orange)' : '#334155',
                                    color: isPrem ? '#000000' : '#e2e8f0',
                                    fontWeight: isPrem ? 600 : 400,
                                  }}
                                  title={`${seat.rowLabel}${seat.seatNumber} (${seat.seatType})`}
                                >
                                  {seat.seatNumber}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: EVENTS & MOVIES */}
        {activeTab === 'events' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.375rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>Events &amp; Movies Catalogue</h3>
                <p className="font-serif-editorial" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Add blockbuster films, music tours, comedy standups, or experiences.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.625rem' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter events..."
                    className="cine-input"
                    style={{ paddingLeft: '2.125rem', width: '13rem', minHeight: '40px' }}
                  />
                </div>
                <button type="button" onClick={() => setShowAddEventModal(true)} className="cine-btn cine-btn-primary" style={{ minHeight: '40px' }}>
                  <Plus size={16} />
                  <span>Add New Event</span>
                </button>
              </div>
            </div>

            <div className="cine-admin-grid-3">
              {filteredEvents.map((event) => (
                <div key={event._id} className="cine-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ position: 'relative', aspectRatio: '16 / 9', backgroundColor: '#0f172a', overflow: 'hidden' }}>
                    <img
                      src={event.backdropUrl || event.posterUrl}
                      alt={event.title}
                      loading="lazy"
                      decoding="async"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                    <div style={{ position: 'absolute', top: '0.75rem', left: '0.75rem', display: 'flex', gap: '0.375rem' }}>
                      <span className="cine-badge cine-badge-orange" style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
                        {event.category}
                      </span>
                      <span className="cine-badge" style={{ backgroundColor: 'rgba(0,0,0,0.8)', color: '#ffffff' }}>
                        {event.ageRestriction}
                      </span>
                    </div>
                  </div>

                  <div style={{ padding: '1.125rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', flex: 1, gap: '0.75rem' }}>
                    <div>
                      <h4 className="font-display cine-line-clamp-1" style={{ fontWeight: 500, fontSize: '1rem' }}>
                        {event.title}
                      </h4>
                      <p className="cine-line-clamp-2" style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', lineHeight: 1.5 }}>
                        {event.description}
                      </p>
                    </div>

                    <div style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <span className="type-meta cine-truncate" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>
                        {event.duration ? event.duration + ' mins' : 'Runtime pending'} • {event.language}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(event._id, event.title)}
                        aria-label={`Delete ${event.title}`}
                        className="cine-btn cine-btn-ghost"
                        style={{ minHeight: '32px', padding: '0.375rem', color: 'var(--color-red-light)' }}
                        title="Delete Event"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: SHOWS */}
        {activeTab === 'shows' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.375rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>Shows &amp; Showtime Scheduling</h3>
                <p className="font-serif-editorial" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Link an Event with a Venue Hall, start time, format, and ticket price.
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.625rem' }}>
                <div style={{ position: 'relative' }}>
                  <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Filter shows..."
                    className="cine-input"
                    style={{ paddingLeft: '2.125rem', width: '13rem', minHeight: '40px' }}
                  />
                </div>
                <button type="button" onClick={() => setShowAddShowModal(true)} className="cine-btn cine-btn-primary" style={{ minHeight: '40px' }}>
                  <Plus size={16} />
                  <span>Schedule Show</span>
                </button>
              </div>
            </div>

            <div className="cine-admin-mobile-list">
              {filteredShows.map((show) => {
                const ev = typeof show.eventId === 'object' ? show.eventId : events.find((e) => e._id === show.eventId);
                const h = typeof show.hallId === 'object' ? show.hallId : halls.find((x) => x._id === show.hallId);
                return (
                  <div key={show._id} className="cine-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '0.5rem' }}>
                      <div style={{ minWidth: 0 }}>
                        <h4 className="font-display cine-truncate" style={{ fontWeight: 500, fontSize: '0.875rem' }}>
                          {ev?.title || 'Event'}
                        </h4>
                        <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{h?.name || 'Hall'}</p>
                      </div>
                      <button type="button" disabled={show.status === 'CANCELLED'} onClick={() => handleCancelShow(show._id)} aria-label="Cancel show" className="cine-btn cine-btn-ghost" style={{ minHeight: '32px', padding: '0.375rem' }}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="type-meta" style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                      <span>{new Date(show.startTime).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                      <span style={{ color: 'var(--color-emerald-light)' }}>₹{show.price}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="cine-admin-table-wrap">
              <div style={{ overflowX: 'auto' }}>
                <table className="cine-admin-table">
                  <thead>
                    <tr>
                      <th>Event Title</th>
                      <th>Venue &amp; Hall</th>
                      <th>Date &amp; Time</th>
                      <th>Format</th>
                      <th>Base Price</th>
                      <th>Status</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredShows.map((show) => {
                      const ev = typeof show.eventId === 'object' ? show.eventId : events.find((e) => e._id === show.eventId);
                      const h = typeof show.hallId === 'object' ? show.hallId : halls.find((x) => x._id === show.hallId);
                      const v = h ? venues.find((x) => String(x._id) === String(h.venueId?._id || h.venueId)) : null;

                      return (
                        <tr key={show._id}>
                          <td style={{ fontWeight: 500 }}>{ev?.title || 'Event'}</td>
                          <td>
                            <div>{v?.name || 'Venue'}</div>
                            <div className="type-meta" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{h?.name || 'Hall'}</div>
                          </td>
                          <td className="type-meta">
                            {new Date(show.startTime).toLocaleString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </td>
                          <td>
                            <span className="cine-badge cine-badge-orange">{show.format || 'Standard 2D'}</span>
                          </td>
                          <td className="type-meta" style={{ color: 'var(--color-emerald-light)', fontWeight: 500 }}>₹{show.price}</td>
                          <td>
                            <span className={show.status === 'CANCELLED' ? 'cine-badge cine-badge-red' : 'cine-badge cine-badge-emerald'}>{show.status}</span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              disabled={show.status === 'CANCELLED'} onClick={() => handleCancelShow(show._id)}
                              aria-label="Cancel show"
                              className="cine-btn cine-btn-ghost"
                              style={{ minHeight: '32px', padding: '0.375rem', color: 'var(--color-red-light)' }}
                            >
                              <Trash2 size={16} />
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

        {activeTab === 'users' && (
          <div className="cine-admin-grid-3">
            {allUsers.map(account => (
              <div className="cine-card" key={account._id} style={{ padding: '1rem', display: 'grid', gap: '0.6rem', overflowWrap: 'anywhere' }}>
                <strong>{account.fullName}</strong>
                <span>{account.email}</span>
                <span>{account.role}</span>

              </div>
            ))}
          </div>
        )}

        {/* TAB 5: BOOKINGS */}
        {activeTab === 'bookings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.375rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
              <div>
                <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>
                  Bookings &amp; Payment Transactions
                </h3>
                <p className="font-serif-editorial" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                  Live reservations persisted in MongoDB with payment records.
                </p>
              </div>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search ref, user, seats..."
                  className="cine-input"
                  style={{ paddingLeft: '2.125rem', width: '14rem', minHeight: '40px' }}
                />
              </div>
            </div>

            <div className="cine-admin-table-wrap" style={{ display: 'block' }}>
              <div style={{ overflowX: 'auto' }}>
                <table className="cine-admin-table">
                  <thead>
                    <tr>
                      <th>Booking Ref</th>
                      <th>User</th>
                      <th>Seats Reserved</th>
                      <th>Total Amount</th>
                      <th>Payment Method</th>
                      <th>Status</th>
                      <th>Booked At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((booking) => {
                      const userObj = typeof booking.userId === 'object' ? booking.userId : allUsers.find((u) => u._id === booking.userId);
                      const payment = payments.find((p) => String(p.bookingId?._id || p.bookingId) === String(booking._id));

                      return (
                        <tr key={booking._id}>
                          <td className="type-meta" style={{ color: 'var(--brand-orange)', fontWeight: 500 }}>
                            {booking.bookingRef}<div>{booking.eventTitle}</div>
                          </td>
                          <td>
                            <div style={{ fontWeight: 500 }}>{userObj?.fullName || 'Guest User'}</div>
                            <div className="type-meta" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{userObj?.email}</div>
                          </td>
                          <td className="type-meta">
                            {booking.seatLabels && booking.seatLabels.length > 0 ? booking.seatLabels.join(', ') : 'General'}
                          </td>
                          <td className="type-meta" style={{ color: 'var(--color-emerald-light)', fontWeight: 500 }}>
                            ₹{Number(booking.totalAmount || 0).toLocaleString()}
                          </td>
                          <td>
                            <span className="cine-badge cine-badge-muted">{payment ? payment.method + ' · ' + payment.status : 'Unpaid'}</span>
                          </td>
                          <td>
                            <span className={`cine-badge ${booking.status === 'cancelled' ? 'cine-badge-red' : 'cine-badge-emerald'}`}>
                              {booking.status}
                            </span>
                            {booking.status !== 'cancelled' && (
                              <button className="cine-btn cine-btn-ghost" onClick={() => setConfirmDialog({
                                title: 'Cancel booking',
                                message: 'Release the seats and request a refund for any captured test payment?',
                                confirmLabel: 'Cancel booking',
                                onConfirm: async () => {
                                  try {
                                    await bookingService.cancelBooking(booking._id);
                                    await refreshData();
                                  } catch (err) { showNotify('error', err.message); }
                                },
                              })}>Cancel</button>
                            )}
                          </td>
                          <td className="type-meta" style={{ color: 'var(--text-muted)' }}>
                            {new Date(booking.bookedAt || booking.createdAt).toLocaleString('en-IN', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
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

        {/* TAB 7: SCHEMA INSPECTOR */}
        {activeTab === 'schema' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div>
              <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem' }}>
                MongoDB Collections &amp; Models Overview
              </h3>
              <p className="font-serif-editorial" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                Live record counts served from Express + Mongoose backend.
              </p>
            </div>

            <div className="cine-admin-grid-3">
              {[
                { name: 'VENUE', fields: ['_id (PK)', 'name', 'city', 'address', 'description', 'status'], count: venues.length },
                { name: 'HALL', fields: ['_id (PK)', 'venueId (FK)', 'name', 'totalRows', 'seatsPerRow', 'capacity'], count: halls.length },
                { name: 'SEAT', fields: ['_id (PK)', 'hallId (FK)', 'rowLabel', 'seatNumber', 'seatType'], count: seats.length },
                { name: 'EVENT', fields: ['_id (PK)', 'title', 'category', 'description', 'duration', 'language', 'posterUrl', 'status'], count: events.length },
                { name: 'SHOW', fields: ['_id (PK)', 'eventId (FK)', 'hallId (FK)', 'startTime', 'endTime', 'price', 'status'], count: shows.length },
                { name: 'SHOW_INVENTORY', fields: ['_id (PK)', 'showId (FK)', 'seatId (FK)', 'status', 'lockExpiresAt', 'heldBy'], count: 'Per-show live' },
                { name: 'USER', fields: ['_id (PK)', 'fullName', 'email (UK)', 'passwordHash', 'role', 'phone'], count: allUsers.length },
                { name: 'BOOKING', fields: ['_id (PK)', 'userId (FK)', 'showId (FK)', 'totalAmount', 'status', 'bookedAt'], count: bookings.length },
                { name: 'PAYMENT', fields: ['_id (PK)', 'bookingId (FK)', 'amount', 'method', 'status', 'transactionReference'], count: payments.length },
              ].map((tbl) => (
                <div key={tbl.name} className="cine-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
                    <span className="type-meta" style={{ fontWeight: 500, fontSize: '12px', color: 'var(--brand-orange)' }}>{tbl.name}</span>
                    <span className="type-meta" style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{tbl.count} records</span>
                  </div>
                  <ul className="type-meta" style={{ fontSize: '11px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    {tbl.fields.map((f) => (
                      <li key={f} className="cine-truncate">• {f}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: TMDB METADATA */}
        {activeTab === 'metadata' && <AdminMetadataPanel onNotify={showNotify} />}
      </div>

      {/* CONFIRMATION DIALOG */}
      {confirmDialog && (
        <div onClick={() => setConfirmDialog(null)} className="cine-modal-backdrop">
          <div
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-label={confirmDialog.title}
            className="cine-modal-panel cine-modal-panel--sm"
            style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertCircle size={20} style={{ color: 'var(--color-red-light)' }} />
                <span>{confirmDialog.title}</span>
              </h3>
              <button type="button" onClick={() => setConfirmDialog(null)} aria-label="Close confirmation" className="cine-dialog-close">
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: '12px', lineHeight: 1.6, color: 'var(--text-secondary)' }}>{confirmDialog.message}</p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
              <button type="button" onClick={() => setConfirmDialog(null)} className="cine-btn cine-btn-ghost">Cancel</button>
              <button
                type="button"
                onClick={() => {
                  const action = confirmDialog.onConfirm;
                  setConfirmDialog(null);
                  void action();
                }}
                className="cine-btn cine-btn-danger-solid"
              >
                {confirmDialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD VENUE MODAL */}
      {showAddVenueModal && (
        <div onClick={() => setShowAddVenueModal(false)} className="cine-modal-backdrop">
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Add New Venue" className="cine-modal-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Building2 size={20} style={{ color: 'var(--brand-orange)' }} /> Add New Venue
              </h3>
              <button type="button" onClick={() => setShowAddVenueModal(false)} aria-label="Close modal" className="cine-dialog-close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateVenue} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Venue Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Cinepolis Luxury Palms"
                  value={newVenue.name}
                  onChange={(e) => setNewVenue({ ...newVenue, name: e.target.value })}
                  className="cine-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>State / Region (India)</label>
                <select
                  value={newVenue.city}
                  onChange={(e) => setNewVenue({ ...newVenue, city: e.target.value })}
                  className="cine-select"
                >
                  {CITIES.map((c) => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Full Physical Address</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Phoenix Mall, Level 3, Bengaluru"
                  value={newVenue.address}
                  onChange={(e) => setNewVenue({ ...newVenue, address: e.target.value })}
                  className="cine-input"
                />
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Description</label>
                <textarea
                  rows={2}
                  placeholder="Brief overview of amenities..."
                  value={newVenue.description}
                  onChange={(e) => setNewVenue({ ...newVenue, description: e.target.value })}
                  className="cine-textarea"
                />
              </div>

              <label>Refreshments (optional)
                <textarea rows={2} className="cine-textarea" value={newVenue.menuText || ''}
                  onChange={e => setNewVenue({ ...newVenue, menuText: e.target.value })}
                  placeholder="Item name | Price in rupees" />
                <small>Use one line per item. Leave blank if the venue has no menu.</small>
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" onClick={() => setShowAddVenueModal(false)} className="cine-btn cine-btn-ghost">Cancel</button>
                <button type="submit" className="cine-btn cine-btn-primary">Create Venue</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD HALL MODAL */}
      {showAddHallModal && (
        <div onClick={() => setShowAddHallModal(false)} className="cine-modal-backdrop">
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Add Hall to Venue" className="cine-modal-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Layers size={20} style={{ color: '#38bdf8' }} /> Add Hall to Venue
              </h3>
              <button type="button" onClick={() => setShowAddHallModal(false)} aria-label="Close modal" className="cine-dialog-close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateHall} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Target Venue</label>
                <select
                  value={newHall.venueId}
                  onChange={(e) => setNewHall({ ...newHall, venueId: e.target.value })}
                  className="cine-select"
                >
                  {venues.map((v) => (
                    <option key={v._id} value={v._id}>{v.name} ({v.city})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Hall / Screen Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Screen 3 (Dolby Atmos)"
                  value={newHall.name}
                  onChange={(e) => setNewHall({ ...newHall, name: e.target.value })}
                  className="cine-input"
                />
              </div>

              <div className="cine-admin-grid-2">
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Total Rows</label>
                  <input
                    type="number"
                    min={2}
                    max={20}
                    value={newHall.totalRows}
                    onChange={(e) => setNewHall({ ...newHall, totalRows: Number(e.target.value) })}
                    className="cine-input type-meta"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Seats per Row</label>
                  <input
                    type="number"
                    min={4}
                    max={30}
                    value={newHall.seatsPerRow}
                    onChange={(e) => setNewHall({ ...newHall, seatsPerRow: Number(e.target.value) })}
                    className="cine-input type-meta"
                  />
                </div>
              </div>

              <p className="font-serif-editorial" style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                * Backend will generate {newHall.totalRows * newHall.seatsPerRow} seats for this hall.
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" onClick={() => setShowAddHallModal(false)} className="cine-btn cine-btn-ghost">Cancel</button>
                <button type="submit" className="cine-btn cine-btn-primary">Add Hall &amp; Generate Seats</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD EVENT MODAL */}
      {showAddEventModal && (
        <div onClick={() => setShowAddEventModal(false)} className="cine-modal-backdrop">
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Publish New Event or Movie" className="cine-modal-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Film size={20} style={{ color: 'var(--brand-orange)' }} /> Publish New Event / Movie
              </h3>
              <button type="button" onClick={() => setShowAddEventModal(false)} aria-label="Close modal" className="cine-dialog-close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <label>Location
                <select className="cine-input" value={newEvent.city} onChange={e => setNewEvent({ ...newEvent, city: e.target.value })}>
                  {CITIES.map(city => <option key={city.name}>{city.name}</option>)}
                </select>
              </label>
              <label>Organizer
                <input required className="cine-input" value={newEvent.organizer} onChange={e => setNewEvent({ ...newEvent, organizer: e.target.value })} />
              </label>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramayana"
                  value={newEvent.title}
                  onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="cine-input"
                />
              </div>

              <div className="cine-admin-grid-2">
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Category</label>
                  <select
                    value={newEvent.category}
                    onChange={(e) => setNewEvent({ ...newEvent, category: e.target.value })}
                    className="cine-select"
                  >
                    <option value="movies">Movies</option>
                    <option value="concerts">Concerts</option>
                    <option value="comedy">Standup Comedy</option>
                    <option value="theatre">Theatre</option>
                    <option value="experiences">Experiences</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Age Restriction</label>
                  <select
                    value={newEvent.ageRestriction}
                    onChange={(e) => setNewEvent({ ...newEvent, ageRestriction: e.target.value })}
                    className="cine-select"
                  >
                    <option value="All ages">All ages</option>
                    <option value="18+">18+</option>
                    <option value="21+">21+</option>
                  </select>
                </div>
              </div>

              <div className="cine-admin-grid-2">
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Duration (Minutes)</label>
                  <input
                    type="number"
                    min={30}
                    max={360}
                    value={newEvent.duration}
                    onChange={(e) => setNewEvent({ ...newEvent, duration: Number(e.target.value) })}
                    className="cine-input type-meta"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Languages</label>
                  <input
                    type="text"
                    value={newEvent.language}
                    onChange={(e) => setNewEvent({ ...newEvent, language: e.target.value })}
                    className="cine-input"
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Poster Image URL</label>
                <input
                  type="url"
                  required
                  value={newEvent.posterUrl}
                  onChange={(e) => setNewEvent({ ...newEvent, posterUrl: e.target.value })}
                  className="cine-input"
                />
              </div>

              <label>Wide banner URL (optional)
                <input type="url" className="cine-input" value={newEvent.bannerUrl}
                  onChange={e => setNewEvent({ ...newEvent, bannerUrl: e.target.value })} />
              </label>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Synopsis</label>
                <textarea
                  rows={2}
                  required
                  value={newEvent.description}
                  onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                  placeholder="Plot summary or concert tour highlight..."
                  className="cine-textarea"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" onClick={() => setShowAddEventModal(false)} className="cine-btn cine-btn-ghost">Cancel</button>
                <button type="submit" className="cine-btn cine-btn-primary">Publish Event</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD SHOW MODAL */}
      {showAddShowModal && (
        <div onClick={() => setShowAddShowModal(false)} className="cine-modal-backdrop">
          <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Schedule Showtime" className="cine-modal-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 className="font-display" style={{ fontWeight: 500, fontSize: '1.125rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Calendar size={20} style={{ color: 'var(--color-emerald-light)' }} /> Schedule Showtime
              </h3>
              <button type="button" onClick={() => setShowAddShowModal(false)} aria-label="Close modal" className="cine-dialog-close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateShow} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Select Event</label>
                <select
                  value={newShow.eventId}
                  onChange={e => {
                    const event = events.find(item => item._id === e.target.value);
                    setNewShow({ ...newShow, eventId: e.target.value, duration: '',
                      format: event?.category === 'movies' ? 'Standard 2D' : 'Live' });
                  }}
                  className="cine-select"
                >
                  {events.map((ev) => (
                    <option key={ev._id} value={ev._id}>{ev.title}</option>
                  ))}
                </select>
              </div>

              {!events.find(ev => ev._id === newShow.eventId)?.duration && (
                <label>Duration in minutes
                  <input className="cine-input" type="number" required min="1" max="1440"
                    value={newShow.duration || ''} onChange={e => setNewShow({ ...newShow, duration: e.target.value })} />
                </label>
              )}

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Select Venue &amp; Hall</label>
                <select
                  value={newShow.hallId}
                  onChange={(e) => setNewShow({ ...newShow, hallId: e.target.value })}
                  className="cine-select"
                >
                  {halls.map((h) => {
                    const v = venues.find((x) => String(x._id) === String(h.venueId?._id || h.venueId));
                    return (
                      <option key={h._id} value={h._id}>
                        {h.name} @ {v?.name || 'Venue'}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="cine-admin-grid-2">
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Start Time</label>
                  <input
                    type="datetime-local" required
                    value={newShow.startTime}
                    onChange={(e) => setNewShow({ ...newShow, startTime: e.target.value })}
                    className="cine-input type-meta"
                  />
                </div>
                <div>
                  <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Base Price (₹)</label>
                  <input
                    type="number"
                    min={50}
                    max={10000}
                    value={newShow.price}
                    onChange={(e) => setNewShow({ ...newShow, price: Number(e.target.value) })}
                    className="cine-input type-meta"
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-secondary)' }}>Exhibition Format</label>
                <select
                  value={newShow.format}
                  onChange={(e) => setNewShow({ ...newShow, format: e.target.value })}
                  className="cine-select"
                >
                  <option value="IMAX 3D">Laser IMAX 3D</option>
                  <option value="Dolby Atmos">Dolby Atmos 7.1</option>
                  <option value="ScreenX">ScreenX 270°</option>
                  <option value="4DX">4DX Motion</option>
                  <option value="Standard 2D">Standard 2D</option>
                  <option value="Live">Live performance</option>
                  <option value="Live Stadium Tour">Live Stadium Tour</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                <button type="button" onClick={() => setShowAddShowModal(false)} className="cine-btn cine-btn-ghost">Cancel</button>
                <button type="submit" className="cine-btn cine-btn-primary">Schedule Show</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
