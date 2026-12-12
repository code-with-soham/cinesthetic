// Logical Database Schema Type Definitions based on ER Diagram

export type VenueStatus = 'active' | 'maintenance' | 'inactive';

export type EventCategory = 'movies' | 'concerts' | 'comedy' | 'theatre' | 'experiences' | 'workshops';

export type EventStatus = 'active' | 'upcoming' | 'archived';

export type AgeRating = 'U' | 'UA' | 'UA 16+' | 'A' | 'PG' | 'PG-13' | 'R' | 'All Ages' | '18+';

export type SeatType = 'regular' | 'premium' | 'vip' | 'recliner';

export type ShowStatus = 'scheduled' | 'running' | 'completed' | 'cancelled';

export type InventoryStatus = 'available' | 'held' | 'booked';

export type UserRole = 'user' | 'admin';

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'wallet';

export type PaymentStatus = 'success' | 'failed' | 'refunded';

// 1. VENUE
export interface DbVenue {
  _id: string; // ObjectId PK
  name: string;
  city: string;
  address: string;
  description: string;
  status: VenueStatus;
  amenities?: string[];
}

// 2. HALL
export interface DbHall {
  _id: string; // ObjectId PK
  venueId: string; // ObjectId FK
  name: string;
  totalRows: number;
  seatsPerRow: number;
  capacity: number;
}

// 3. SEAT
export interface DbSeat {
  _id: string; // ObjectId PK
  hallId: string; // ObjectId FK
  rowLabel: string; // e.g. "A", "B"
  seatNumber: number; // e.g. 1, 2, 3
  seatType: SeatType;
}

// 4. EVENT
export interface DbEvent {
  _id: string; // ObjectId PK
  title: string;
  category: EventCategory;
  description: string;
  duration: number; // integer (in minutes)
  language: string;
  posterUrl: string;
  bannerUrl: string;
  ageRating: AgeRating;
  status: EventStatus;
  createdAt: string; // datetime ISO
  ticketCountBooked?: number;
}

// 5. SHOW
export interface DbShow {
  _id: string; // ObjectId PK
  eventId: string; // ObjectId FK
  hallId: string; // ObjectId FK
  startTime: string; // datetime ISO
  endTime: string; // datetime ISO
  price: number; // decimal
  status: ShowStatus;
  format?: string; // 'IMAX 3D', 'Dolby Atmos', etc.
}

// 6. SHOW_INVENTORY
export interface DbShowInventory {
  _id: string; // ObjectId PK
  showId: string; // ObjectId FK
  seatId: string; // ObjectId FK
  status: InventoryStatus;
  holdUntil?: string | null; // datetime ISO
  version: number; // integer
}

// 7. USER
export interface DbUser {
  _id: string; // ObjectId PK
  fullName: string;
  email: string; // UK
  passwordHash: string;
  role: UserRole; // 'user' | 'admin'
  phone: string;
  createdAt: string; // datetime ISO
  updatedAt: string; // datetime ISO
}

// 8. BOOKING
export interface DbBooking {
  _id: string; // ObjectId PK
  userId: string; // ObjectId FK
  showId: string; // ObjectId FK
  totalAmount: number; // decimal
  status: BookingStatus;
  bookedAt: string; // datetime ISO
  seatLabels?: string[]; // convenience display
}

// 9. BOOKING_SEAT
export interface DbBookingSeat {
  _id: string; // ObjectId PK
  bookingId: string; // ObjectId FK
  inventoryId: string; // ObjectId FK
}

// 10. PAYMENT
export interface DbPayment {
  _id: string; // ObjectId PK
  bookingId: string; // ObjectId FK
  amount: number; // decimal
  method: PaymentMethod;
  status: PaymentStatus;
  transactionReference: string;
  paidAt: string; // datetime ISO
}
