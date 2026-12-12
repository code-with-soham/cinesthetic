import {
  DbUser,
  DbVenue,
  DbHall,
  DbSeat,
  DbEvent,
  DbShow,
  DbShowInventory,
  DbBooking,
  DbBookingSeat,
  DbPayment,
  SeatType
} from '../types/schema';
import { MOCK_MOVIES, MOCK_EVENTS } from './mockData';

const STORAGE_KEYS = {
  USERS: 'cinestore_db_users_v2',
  VENUES: 'cinestore_db_venues_v2',
  HALLS: 'cinestore_db_halls_v2',
  SEATS: 'cinestore_db_seats_v2',
  EVENTS: 'cinestore_db_events_v2',
  SHOWS: 'cinestore_db_shows_v2',
  INVENTORY: 'cinestore_db_inventory_v2',
  BOOKINGS: 'cinestore_db_bookings_v2',
  BOOKING_SEATS: 'cinestore_db_booking_seats_v2',
  PAYMENTS: 'cinestore_db_payments_v2',
  AUTH_SESSION: 'cinestore_db_auth_session_v2'
};

// Unique ObjectId generator helper (MongoDB style 24 hex char)
export const generateObjectId = (): string => {
  const timestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
  const random = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return `${timestamp}${random}`;
};

// Initial Seed Users
export const SEED_USERS: DbUser[] = [
  {
    _id: '670000000000000000000001',
    fullName: 'Chief Operations Admin',
    email: 'admin@cinestore.in',
    passwordHash: 'admin123',
    role: 'admin',
    phone: '+91 98765 43210',
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-10-12T10:00:00Z'
  },
  {
    _id: '670000000000000000000002',
    fullName: 'Koushik Hashcode',
    email: 'koushik.hashcode@gmail.com',
    passwordHash: 'user123',
    role: 'user',
    phone: '+91 98112 23344',
    createdAt: '2026-02-15T14:30:00Z',
    updatedAt: '2026-10-12T10:00:00Z'
  },
  {
    _id: '670000000000000000000003',
    fullName: 'Priya Sharma',
    email: 'priya.sharma@example.in',
    passwordHash: 'user123',
    role: 'user',
    phone: '+91 97234 56789',
    createdAt: '2026-03-20T11:00:00Z',
    updatedAt: '2026-10-12T10:00:00Z'
  }
];

// Initial Seed Venues (Indian States)
export const SEED_VENUES: DbVenue[] = [
  {
    _id: '670000000000000000000011',
    name: 'INOX Luxe & Laser IMAX',
    city: 'Maharashtra',
    address: 'Grand Palladium Mall, 4th Floor, Lower Parel, Mumbai',
    description: 'Flagship cinema pavilion featuring commercial dual-laser IMAX, 4DX motion auditoriums, and gourmet dining lounge.',
    status: 'active',
    amenities: ['Laser IMAX', 'Recliner Lounges', 'Gourmet Dining', 'Dolby Atmos 7.1', 'Valet Parking']
  },
  {
    _id: '670000000000000000000012',
    name: "PVR Director's Cut & VIP Lounge",
    city: 'Delhi NCR',
    address: 'Ambience Mall, Nelson Mandela Marg, Vasant Kunj, New Delhi',
    description: 'Super-premium luxury cinema experience with butler in-seat dining and bespoke bar service.',
    status: 'active',
    amenities: ['In-seat Butler Service', 'Chef Special Menu', 'Dolby Vision', 'Premium Recliners']
  },
  {
    _id: '670000000000000000000013',
    name: 'Cinépolis ScreenX & Atmos',
    city: 'Karnataka',
    address: 'Forum South Mall, Konanakunte, Bengaluru',
    description: 'Innovative panoramic 270-degree ScreenX theater with state-of-the-art acoustic tuning.',
    status: 'active',
    amenities: ['ScreenX 270°', 'Standard Seats', 'Popcorn Bar', 'Dolby Atmos']
  },
  {
    _id: '670000000000000000000014',
    name: 'D.Y. Patil Sports Stadium & Arena',
    city: 'Maharashtra',
    address: 'Sector 7, Nerul, Navi Mumbai',
    description: 'Massive world-class sports and live concert stadium with 55,000 capacity and state-of-the-art lighting.',
    status: 'active',
    amenities: ['VIP Hospitality Suites', 'Stadium Sound', 'Ample Parking', 'Merchandise Booths']
  }
];

// Initial Seed Halls
export const SEED_HALLS: DbHall[] = [
  {
    _id: '670000000000000000000021',
    venueId: '670000000000000000000011',
    name: 'Screen 1 (Laser IMAX)',
    totalRows: 8,
    seatsPerRow: 12,
    capacity: 96
  },
  {
    _id: '670000000000000000000022',
    venueId: '670000000000000000000011',
    name: 'Screen 2 (Dolby Prime)',
    totalRows: 6,
    seatsPerRow: 10,
    capacity: 60
  },
  {
    _id: '670000000000000000000023',
    venueId: '670000000000000000000012',
    name: 'Auditorium 1 (VIP Luxe)',
    totalRows: 6,
    seatsPerRow: 8,
    capacity: 48
  },
  {
    _id: '670000000000000000000024',
    venueId: '670000000000000000000013',
    name: 'Screen 1 (ScreenX 270)',
    totalRows: 7,
    seatsPerRow: 10,
    capacity: 70
  },
  {
    _id: '670000000000000000000025',
    venueId: '670000000000000000000014',
    name: 'Main Concert Arena Bowl',
    totalRows: 10,
    seatsPerRow: 14,
    capacity: 140
  }
];

// Helper to generate initial seat array for a hall
export const generateHallSeats = (hallId: string, rows: number, seatsPerRow: number): DbSeat[] => {
  const rowLetters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const seats: DbSeat[] = [];

  for (let r = 0; r < rows; r++) {
    const rowLabel = rowLetters[r] || `R${r + 1}`;
    let seatType: SeatType = 'regular';
    if (r === 0 || r === 1) seatType = 'vip'; // front VIP / recliner
    else if (r === 2 || r === 3) seatType = 'premium';
    else if (r >= rows - 2) seatType = 'recliner';

    for (let num = 1; num <= seatsPerRow; num++) {
      seats.push({
        _id: generateObjectId(),
        hallId,
        rowLabel,
        seatNumber: num,
        seatType
      });
    }
  }
  return seats;
};

// Initial Seed Events
export const SEED_EVENTS: DbEvent[] = [
  ...MOCK_MOVIES.map((m, idx) => ({
    _id: `67000000000000000000010${idx + 1}`,
    title: m.title,
    category: 'movies' as const,
    description: m.synopsis,
    duration: 166,
    language: m.language.join(', '),
    posterUrl: m.poster,
    bannerUrl: m.backdrop,
    ageRating: (m.certification as any) || 'UA 16+',
    status: 'active' as const,
    createdAt: '2026-03-01T10:00:00Z',
    ticketCountBooked: m.ticketCountBooked || 120
  })),
  ...MOCK_EVENTS.map((e, idx) => ({
    _id: `67000000000000000000020${idx + 1}`,
    title: e.title,
    category: e.category as any,
    description: e.synopsis,
    duration: 180,
    language: e.language,
    posterUrl: e.image,
    bannerUrl: e.backdrop,
    ageRating: (e.ageRestriction as any) || 'All Ages',
    status: 'active' as const,
    createdAt: '2026-04-01T10:00:00Z',
    ticketCountBooked: 240
  }))
];

// Initial Seed Shows
export const SEED_SHOWS: DbShow[] = [
  {
    _id: '670000000000000000000301',
    eventId: '670000000000000000000101', // Dune Part Two
    hallId: '670000000000000000000021', // Screen 1 IMAX
    startTime: '2026-10-24T10:30:00Z',
    endTime: '2026-10-24T13:15:00Z',
    price: 450,
    status: 'scheduled',
    format: 'IMAX 3D'
  },
  {
    _id: '670000000000000000000302',
    eventId: '670000000000000000000101',
    hallId: '670000000000000000000021',
    startTime: '2026-10-24T14:45:00Z',
    endTime: '2026-10-24T17:30:00Z',
    price: 480,
    status: 'scheduled',
    format: 'IMAX 3D'
  },
  {
    _id: '670000000000000000000303',
    eventId: '670000000000000000000201', // Coldplay
    hallId: '670000000000000000000025', // Main Concert Arena
    startTime: '2026-10-24T19:30:00Z',
    endTime: '2026-10-24T22:30:00Z',
    price: 2499,
    status: 'scheduled',
    format: 'Live Stadium Tour'
  }
];

// Initial Seed Bookings & Payments
export const SEED_BOOKINGS: DbBooking[] = [
  {
    _id: '670000000000000000000501',
    userId: '670000000000000000000002', // Koushik
    showId: '670000000000000000000301',
    totalAmount: 900,
    status: 'confirmed',
    bookedAt: '2026-10-10T14:22:10Z',
    seatLabels: ['F12', 'F13']
  }
];

export const SEED_PAYMENTS: DbPayment[] = [
  {
    _id: '670000000000000000000601',
    bookingId: '670000000000000000000501',
    amount: 900,
    method: 'upi',
    status: 'success',
    transactionReference: 'UPI-TXN-99882211',
    paidAt: '2026-10-10T14:23:05Z'
  }
];

// Persistent Store Manager
class SchemaDatabaseManager {
  private users: DbUser[] = [];
  private venues: DbVenue[] = [];
  private halls: DbHall[] = [];
  private seats: DbSeat[] = [];
  private events: DbEvent[] = [];
  private shows: DbShow[] = [];
  private inventory: DbShowInventory[] = [];
  private bookings: DbBooking[] = [];
  private bookingSeats: DbBookingSeat[] = [];
  private payments: DbPayment[] = [];
  private activeUser: DbUser | null = null;

  constructor() {
    this.init();
  }

  private safeReadJson<T>(key: string, fallback: T): { value: T; loaded: boolean } {
    if (typeof window === 'undefined') return { value: fallback, loaded: false };
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return { value: fallback, loaded: false };
      const parsed = JSON.parse(raw);
      return { value: parsed as T, loaded: true };
    } catch {
      return { value: fallback, loaded: false };
    }
  }

  private safeWriteJson(key: string, value: unknown): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota or restricted privacy mode errors gracefully
    }
  }

  private init() {
    if (typeof window === 'undefined') return;

    // Load or seed Users
    const usersRes = this.safeReadJson<DbUser[]>(STORAGE_KEYS.USERS, SEED_USERS);
    this.users = Array.isArray(usersRes.value) && usersRes.value.length > 0 ? usersRes.value : SEED_USERS;
    if (!usersRes.loaded) this.saveUsers();

    // Load or seed Venues
    const venuesRes = this.safeReadJson<DbVenue[]>(STORAGE_KEYS.VENUES, SEED_VENUES);
    this.venues = Array.isArray(venuesRes.value) ? venuesRes.value : SEED_VENUES;
    if (!venuesRes.loaded) this.saveVenues();

    // Load or seed Halls
    const hallsRes = this.safeReadJson<DbHall[]>(STORAGE_KEYS.HALLS, SEED_HALLS);
    this.halls = Array.isArray(hallsRes.value) ? hallsRes.value : SEED_HALLS;
    if (!hallsRes.loaded) this.saveHalls();

    // Load or seed Seats
    const seatsRes = this.safeReadJson<DbSeat[]>(STORAGE_KEYS.SEATS, []);
    if (seatsRes.loaded && Array.isArray(seatsRes.value)) {
      this.seats = seatsRes.value;
    } else {
      // Generate default seats for each seed hall
      this.seats = this.halls.flatMap((h) => generateHallSeats(h._id, h.totalRows, h.seatsPerRow));
      this.saveSeats();
    }

    // Load or seed Events
    const eventsRes = this.safeReadJson<DbEvent[]>(STORAGE_KEYS.EVENTS, SEED_EVENTS);
    this.events = Array.isArray(eventsRes.value) ? eventsRes.value : SEED_EVENTS;
    if (!eventsRes.loaded) this.saveEvents();

    // Load or seed Shows
    const showsRes = this.safeReadJson<DbShow[]>(STORAGE_KEYS.SHOWS, SEED_SHOWS);
    this.shows = Array.isArray(showsRes.value) ? showsRes.value : SEED_SHOWS;
    if (!showsRes.loaded) this.saveShows();

    // Load or seed Bookings & Payments
    const bookingsRes = this.safeReadJson<DbBooking[]>(STORAGE_KEYS.BOOKINGS, SEED_BOOKINGS);
    this.bookings = Array.isArray(bookingsRes.value) ? bookingsRes.value : SEED_BOOKINGS;
    if (!bookingsRes.loaded) this.saveBookings();

    const paymentsRes = this.safeReadJson<DbPayment[]>(STORAGE_KEYS.PAYMENTS, SEED_PAYMENTS);
    this.payments = Array.isArray(paymentsRes.value) ? paymentsRes.value : SEED_PAYMENTS;
    if (!paymentsRes.loaded) this.savePayments();

    // Load active session (default to Koushik Hashcode for a seamless first load)
    const sessionRes = this.safeReadJson<DbUser | null>(STORAGE_KEYS.AUTH_SESSION, null);
    if (sessionRes.loaded && sessionRes.value && typeof sessionRes.value.email === 'string') {
      this.activeUser = sessionRes.value;
    } else {
      this.activeUser = this.users.find((u) => u.role === 'user') || this.users[1] || null;
      this.saveSession();
    }
  }

  // Storage Savers
  private saveUsers() { this.safeWriteJson(STORAGE_KEYS.USERS, this.users); }
  private saveVenues() { this.safeWriteJson(STORAGE_KEYS.VENUES, this.venues); }
  private saveHalls() { this.safeWriteJson(STORAGE_KEYS.HALLS, this.halls); }
  private saveSeats() { this.safeWriteJson(STORAGE_KEYS.SEATS, this.seats); }
  private saveEvents() { this.safeWriteJson(STORAGE_KEYS.EVENTS, this.events); }
  private saveShows() { this.safeWriteJson(STORAGE_KEYS.SHOWS, this.shows); }
  private saveBookings() { this.safeWriteJson(STORAGE_KEYS.BOOKINGS, this.bookings); }
  private savePayments() { this.safeWriteJson(STORAGE_KEYS.PAYMENTS, this.payments); }
  private saveSession() {
    if (typeof window === 'undefined') return;
    try {
      if (this.activeUser) {
        window.localStorage.setItem(STORAGE_KEYS.AUTH_SESSION, JSON.stringify(this.activeUser));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
      }
    } catch {
      // Ignore storage quota or restricted privacy mode errors gracefully
    }
  }

  // --- AUTH METHODS ---
  public getActiveUser(): DbUser | null {
    return this.activeUser;
  }

  public login(email: string, passwordHash: string, requestedRole?: 'user' | 'admin'): { success: boolean; user?: DbUser; message?: string } {
    const user = this.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      return { success: false, message: 'No account found with this email address.' };
    }
    if (user.passwordHash !== passwordHash) {
      return { success: false, message: 'Incorrect password entered.' };
    }
    if (requestedRole && user.role !== requestedRole) {
      return {
        success: false,
        message: `This account has ${user.role.toUpperCase()} privileges, not ${requestedRole.toUpperCase()} credentials.`
      };
    }
    this.activeUser = user;
    this.saveSession();
    return { success: true, user };
  }

  public register(fullName: string, email: string, passwordHash: string, phone: string, role: 'user' | 'admin' = 'user'): { success: boolean; user?: DbUser; message?: string } {
    const existing = this.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (existing) {
      return { success: false, message: 'An account with this email already exists. Please log in.' };
    }
    const newUser: DbUser = {
      _id: generateObjectId(),
      fullName,
      email: email.trim().toLowerCase(),
      passwordHash,
      role,
      phone: phone || '+91 99000 00000',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    this.users.push(newUser);
    this.saveUsers();
    this.activeUser = newUser;
    this.saveSession();
    return { success: true, user: newUser };
  }

  public logout(): void {
    this.activeUser = null;
    this.saveSession();
  }

  public switchUser(user: DbUser): void {
    this.activeUser = user;
    this.saveSession();
  }

  public getAllUsers(): DbUser[] {
    return [...this.users];
  }

  // --- VENUE CRUD ---
  public getVenues(): DbVenue[] {
    return [...this.venues];
  }

  public addVenue(data: Omit<DbVenue, '_id'>): DbVenue {
    const venue: DbVenue = {
      _id: generateObjectId(),
      ...data
    };
    this.venues.unshift(venue);
    this.saveVenues();
    return venue;
  }

  public updateVenue(id: string, updates: Partial<DbVenue>): DbVenue | null {
    const idx = this.venues.findIndex((v) => v._id === id);
    if (idx === -1) return null;
    this.venues[idx] = { ...this.venues[idx], ...updates };
    this.saveVenues();
    return this.venues[idx];
  }

  public deleteVenue(id: string): boolean {
    this.venues = this.venues.filter((v) => v._id !== id);
    this.saveVenues();
    return true;
  }

  // --- HALL CRUD ---
  public getHalls(venueId?: string): DbHall[] {
    if (venueId) {
      return this.halls.filter((h) => h.venueId === venueId);
    }
    return [...this.halls];
  }

  public addHall(data: Omit<DbHall, '_id' | 'capacity'> & { capacity?: number }): DbHall {
    const calculatedCapacity = data.capacity || (data.totalRows * data.seatsPerRow);
    const hall: DbHall = {
      _id: generateObjectId(),
      ...data,
      capacity: calculatedCapacity
    };
    this.halls.push(hall);
    this.saveHalls();

    // Automatically generate seats for this hall
    const newSeats = generateHallSeats(hall._id, hall.totalRows, hall.seatsPerRow);
    this.seats = [...this.seats, ...newSeats];
    this.saveSeats();

    return hall;
  }

  public deleteHall(id: string): boolean {
    this.halls = this.halls.filter((h) => h._id !== id);
    this.saveHalls();
    this.seats = this.seats.filter((s) => s.hallId !== id);
    this.saveSeats();
    return true;
  }

  // --- SEAT CRUD ---
  public getSeats(hallId: string): DbSeat[] {
    return this.seats.filter((s) => s.hallId === hallId);
  }

  public addSeat(data: Omit<DbSeat, '_id'>): DbSeat {
    const seat: DbSeat = {
      _id: generateObjectId(),
      ...data
    };
    this.seats.push(seat);
    this.saveSeats();
    return seat;
  }

  public updateSeatType(seatId: string, seatType: SeatType): boolean {
    const seat = this.seats.find((s) => s._id === seatId);
    if (seat) {
      seat.seatType = seatType;
      this.saveSeats();
      return true;
    }
    return false;
  }

  public regenerateHallSeats(hallId: string, rows: number, seatsPerRow: number): DbSeat[] {
    this.seats = this.seats.filter((s) => s.hallId !== hallId);
    const newSeats = generateHallSeats(hallId, rows, seatsPerRow);
    this.seats = [...this.seats, ...newSeats];
    this.saveSeats();
    return newSeats;
  }

  // --- EVENT CRUD ---
  public getEvents(): DbEvent[] {
    return [...this.events];
  }

  public addEvent(data: Omit<DbEvent, '_id' | 'createdAt'>): DbEvent {
    const event: DbEvent = {
      _id: generateObjectId(),
      ...data,
      createdAt: new Date().toISOString()
    };
    this.events.unshift(event);
    this.saveEvents();
    return event;
  }

  public updateEvent(id: string, updates: Partial<DbEvent>): DbEvent | null {
    const idx = this.events.findIndex((e) => e._id === id);
    if (idx === -1) return null;
    this.events[idx] = { ...this.events[idx], ...updates };
    this.saveEvents();
    return this.events[idx];
  }

  public deleteEvent(id: string): boolean {
    this.events = this.events.filter((e) => e._id !== id);
    this.saveEvents();
    return true;
  }

  // --- SHOW CRUD ---
  public getShows(eventId?: string): DbShow[] {
    if (eventId) {
      return this.shows.filter((s) => s.eventId === eventId);
    }
    return [...this.shows];
  }

  public addShow(data: Omit<DbShow, '_id'>): DbShow {
    const show: DbShow = {
      _id: generateObjectId(),
      ...data
    };
    this.shows.unshift(show);
    this.saveShows();
    return show;
  }

  public deleteShow(id: string): boolean {
    this.shows = this.shows.filter((s) => s._id !== id);
    this.saveShows();
    return true;
  }

  // --- BOOKING & PAYMENTS ---
  public getBookings(userId?: string): DbBooking[] {
    if (userId) {
      return this.bookings.filter((b) => b.userId === userId);
    }
    return [...this.bookings];
  }

  public addBooking(
    userId: string,
    showId: string,
    totalAmount: number,
    seatLabels: string[],
    paymentMethod: 'upi' | 'card' | 'netbanking' | 'wallet'
  ): { booking: DbBooking; payment: DbPayment } {
    const bookingId = generateObjectId();
    const newBooking: DbBooking = {
      _id: bookingId,
      userId,
      showId,
      totalAmount,
      status: 'confirmed',
      bookedAt: new Date().toISOString(),
      seatLabels
    };
    this.bookings.unshift(newBooking);
    this.saveBookings();

    const newPayment: DbPayment = {
      _id: generateObjectId(),
      bookingId,
      amount: totalAmount,
      method: paymentMethod,
      status: 'success',
      transactionReference: `TXN-${Math.floor(100000 + Math.random() * 900000)}`,
      paidAt: new Date().toISOString()
    };
    this.payments.unshift(newPayment);
    this.savePayments();

    return { booking: newBooking, payment: newPayment };
  }

  public getPayments(): DbPayment[] {
    return [...this.payments];
  }

  // Reset to default seed
  public resetToSeed(): void {
    this.users = SEED_USERS;
    this.venues = SEED_VENUES;
    this.halls = SEED_HALLS;
    this.seats = this.halls.flatMap((h) => generateHallSeats(h._id, h.totalRows, h.seatsPerRow));
    this.events = SEED_EVENTS;
    this.shows = SEED_SHOWS;
    this.bookings = SEED_BOOKINGS;
    this.payments = SEED_PAYMENTS;
    this.activeUser = SEED_USERS[1]; // Koushik

    this.saveUsers();
    this.saveVenues();
    this.saveHalls();
    this.saveSeats();
    this.saveEvents();
    this.saveShows();
    this.saveBookings();
    this.savePayments();
    this.saveSession();
  }
}

export const schemaDb = new SchemaDatabaseManager();
