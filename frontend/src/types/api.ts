export type UserRole = 'ATTENDEE' | 'ORGANIZER';

export type EventStatus = 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'CANCELLED';

export type LocationType = 'VENUE' | 'IN_PERSON' | 'ONLINE' | 'HYBRID';

export type StreamPlatform = 'ZOOM' | 'GOOGLE_MEET' | 'YOUTUBE_LIVE' | 'CUSTOM';

export type EventVisibility = 'PUBLIC' | 'PRIVATE';

export type SeatStatus = 'AVAILABLE' | 'HELD' | 'BOOKED';

export type SeatType = 'VVIP' | 'VIP' | 'STANDARD' | 'EARLY_BIRD' | 'AT_GATE' | 'REGULAR';

export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'EXPIRED' | 'CANCELLED';

export interface SpringPage<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
}

export interface ApiErrorResponse {
  status: number;
  error: string;
  message: string;
  path?: string;
}

export interface AuthResponse {
  accessToken?: string;
  token?: string;
  tokenType?: string;
  email?: string;
  fullName?: string;
  role?: UserRole;
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface UserProfile {
  id: number | string;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface Venue {
  id: number | string;
  name: string;
  address: string;
  city: string;
  country?: string;
  capacity: number;
}

export interface CreateVenueRequest {
  name: string;
  address: string;
  city: string;
  country: string;
  capacity: number;
}

export interface EventItem {
  id: number | string;
  venueId?: number | string;
  venueName?: string;
  venueCity?: string;
  venueAddress?: string;
  venue?: {
    id: number | string;
    name: string;
    city: string;
    address?: string;
  };
  title: string;
  description: string;
  startTime?: string;
  endTime?: string;
  eventDate?: string;
  endDate?: string;
  status: EventStatus;
  locationType?: LocationType;
  category?: string;
  eventType?: EventVisibility;
  bannerUrl?: string;
  posterUrl?: string;
  themeColor?: string;
  isFlashSale?: boolean;
  flashSaleLabel?: string;
  streamUrl?: string;
  streamPlatform?: StreamPlatform | string;
  hasLiveStream?: boolean;
  minPrice?: number;
  maxPrice?: number;
  totalSeats?: number;
  availableSeats?: number;
  heldSeats?: number;
  bookedSeats?: number;
}

export interface EventSearchParams {
  q?: string;
  category?: string;
  timeFilter?: string;
  priceFilter?: string;
  hasLiveStream?: boolean;
  flashSaleOnly?: boolean;
  page?: number;
  size?: number;
}

export interface TierSummary {
  section: string;
  total: number;
  available: number;
  held: number;
  booked: number;
  minPrice: number;
  maxPrice: number;
}

export interface SeatSummaryResponse {
  eventId: number | string;
  totalSeats: number;
  availableSeats: number;
  heldSeats: number;
  bookedSeats: number;
  tiers: TierSummary[];
}

export interface CreateEventRequest {
  venueId: number | string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  eventDate?: string;
  endDate?: string;
  locationType?: LocationType;
  category?: string;
  eventType?: EventVisibility;
  bannerUrl?: string;
  posterUrl?: string;
  themeColor?: string;
  isFlashSale?: boolean;
  flashSaleLabel?: string;
  streamUrl?: string;
  streamPlatform?: StreamPlatform | string;
  hasLiveStream?: boolean;
  minPrice?: number;
  maxPrice?: number;
  totalSeats?: number;
  availableSeats?: number;
  heldSeats?: number;
  bookedSeats?: number;
}

export interface EventSearchParams {
  q?: string;
  category?: string;
  timeFilter?: string;
  priceFilter?: string;
  hasLiveStream?: boolean;
  flashSaleOnly?: boolean;
  page?: number;
  size?: number;
}

export interface TierSummary {
  section: string;
  total: number;
  available: number;
  held: number;
  booked: number;
  minPrice: number;
  maxPrice: number;
}

export interface SeatSummaryResponse {
  eventId: number | string;
  totalSeats: number;
  availableSeats: number;
  heldSeats: number;
  bookedSeats: number;
  tiers: TierSummary[];
}

export interface UpdateEventRequest {
  title?: string;
  description?: string;
  venueId?: number | string;
  locationType?: LocationType;
  startTime?: string;
  endTime?: string;
  eventDate?: string;
  endDate?: string;
  category?: string;
  eventType?: EventVisibility;
  bannerUrl?: string;
  posterUrl?: string;
  themeColor?: string;
  isFlashSale?: boolean;
  flashSaleLabel?: string;
  streamUrl?: string;
  streamPlatform?: StreamPlatform | string;
  hasLiveStream?: boolean;
  minPrice?: number;
  maxPrice?: number;
  totalSeats?: number;
  availableSeats?: number;
  heldSeats?: number;
  bookedSeats?: number;
}

export interface EventSearchParams {
  q?: string;
  category?: string;
  timeFilter?: string;
  priceFilter?: string;
  hasLiveStream?: boolean;
  flashSaleOnly?: boolean;
  page?: number;
  size?: number;
}

export interface TierSummary {
  section: string;
  total: number;
  available: number;
  held: number;
  booked: number;
  minPrice: number;
  maxPrice: number;
}

export interface SeatSummaryResponse {
  eventId: number | string;
  totalSeats: number;
  availableSeats: number;
  heldSeats: number;
  bookedSeats: number;
  tiers: TierSummary[];
}

export interface DiscountItem {
  id: number | string;
  eventId: number | string;
  code: string;
  discountPercent: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdAt?: string;
}

export interface CreateDiscountRequest {
  code: string;
  discountPercent: number;
  maxUses?: number;
}

export interface AnnouncementItem {
  id: number | string;
  eventId: number | string;
  title: string;
  message: string;
  targetSection: string;
  createdAt?: string;
}

export interface CreateAnnouncementRequest {
  title: string;
  message: string;
  targetSection?: string;
}

export interface SeatItem {
  id: number | string;
  rowLabel?: string;
  seatNumber: string;
  seatType?: SeatType | string;
  section?: string;
  price: number;
  status: SeatStatus;
}

export interface CreateSeatsRequest {
  rowLabel: string;
  startSeatNumber: number;
  endSeatNumber: number;
  seatType: SeatType;
  price: number;
}

export interface BookedSeatItem {
  seatId?: number | string;
  id?: number | string;
  rowLabel?: string;
  seatNumber: string;
  seatType?: string;
  section?: string;
  price: number;
}

export interface BookingItem {
  id: number | string;
  bookingId: number | string;
  referenceCode?: string;
  ticketCode?: string;
  eventId?: number | string;
  eventTitle?: string;
  eventDate?: string;
  venueName?: string;
  venueCity?: string;
  attendeeName?: string;
  attendeeEmail?: string;
  status: BookingStatus;
  originalAmount: number;
  discountCode?: string;
  discountAmount: number;
  totalAmount: number;
  currency?: string;
  expiresAt?: string;
  confirmedAt?: string;
  seats: BookedSeatItem[];
  announcements?: AnnouncementItem[];
}

export interface HoldSeatsRequest {
  eventId: number | string;
  seatIds: (number | string)[];
}

export interface OrganizerCustomerRow {
  email: string;
  fullName: string;
  tickets: number;
  events: number;
  totalSpent: number;
  firstBoughtAt?: string;
}

export interface OrganizerCustomersSummary {
  totalCustomers: number;
  totalTickets: number;
  totalRevenue: number;
  perCustomerTickets: number;
  perCustomerRevenue: number;
  customers: OrganizerCustomerRow[];
}

export type SellerType = 'INDIVIDUAL' | 'BUSINESS';

export type MpesaPayoutType = 'PHONE' | 'TILL' | 'PAYBILL';

export interface OrganizerProfileRequest {
  sellerType: SellerType;
  organizationName: string;
  logoUrl?: string;
  shortBio?: string;
  location: string;
  country: string;
  mpesaPayoutType: MpesaPayoutType;
  mpesaPayoutNumber?: string;
  agreementSigned: boolean;
  agreementSignedName: string;
}

export interface OrganizerProfile {
  id: number | string;
  userId: number | string;
  sellerType: SellerType;
  organizationName: string;
  logoUrl?: string;
  shortBio?: string;
  location: string;
  country: string;
  mpesaPayoutType?: MpesaPayoutType;
  mpesaPayoutNumber?: string;
  agreementSigned: boolean;
  agreementSignedName?: string;
  agreementSignedAt?: string;
  role: UserRole;
  token?: string;
}

export interface PublicOrganizerProfile {
  organizationName: string;
  sellerType: SellerType;
  logoUrl?: string;
  shortBio?: string;
  location: string;
  country: string;
  verified: boolean;
}

export function normalizePage<T>(data: SpringPage<T> | T[]): SpringPage<T> {
  if (Array.isArray(data)) {
    return {
      content: data,
      totalPages: 1,
      totalElements: data.length,
      number: 0,
      size: data.length || 10,
    };
  }
  return {
    content: Array.isArray(data?.content) ? data.content : [],
    totalPages: typeof data?.totalPages === 'number' ? data.totalPages : 1,
    totalElements: typeof data?.totalElements === 'number' ? data.totalElements : 0,
    number: typeof data?.number === 'number' ? data.number : 0,
    size: typeof data?.size === 'number' ? data.size : 10,
  };
}
