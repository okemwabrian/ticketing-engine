import { apiClient, ApiError, createIdempotencyKey } from '../lib/axios';
import { generateDeterministicReference, generateDeterministicTicketCode } from '../lib/formatters';
import {
  normalizePage,
  type AnnouncementItem,
  type BookingItem,
  type HoldSeatsRequest,
  type OrganizerCustomersSummary,
  type SpringPage,
} from '../types/api';

interface RawBookingResponse {
  id?: number | string;
  bookingId?: number | string;
  referenceCode?: string;
  ticketCode?: string;
  eventId?: number | string;
  eventTitle?: string;
  eventDate?: string;
  venueName?: string;
  venueCity?: string;
  attendeeName?: string;
  attendeeEmail?: string;
  status: BookingItem['status'];
  originalAmount?: number;
  discountCode?: string;
  discountAmount?: number;
  totalAmount: number;
  currency?: string;
  expiresAt?: string;
  confirmedAt?: string;
  seats?: BookingItem['seats'];
  announcements?: AnnouncementItem[];
}

function normalizeBooking(raw: RawBookingResponse): BookingItem {
  const resolvedId = raw.bookingId ?? raw.id ?? 0;
  const referenceCode =
    raw.referenceCode || (raw.status === 'CONFIRMED' ? generateDeterministicReference(resolvedId) : undefined);
  const ticketCode =
    raw.ticketCode ||
    (raw.status === 'CONFIRMED' ? generateDeterministicTicketCode(resolvedId, raw.eventId) : undefined);
  const totalAmount = Number(raw.totalAmount ?? 0);
  const originalAmount = raw.originalAmount !== undefined ? Number(raw.originalAmount) : totalAmount;
  const discountAmount = Number(raw.discountAmount ?? 0);

  return {
    id: resolvedId,
    bookingId: resolvedId,
    referenceCode,
    ticketCode,
    eventId: raw.eventId,
    eventTitle: raw.eventTitle,
    eventDate: raw.eventDate,
    venueName: raw.venueName,
    venueCity: raw.venueCity,
    attendeeName: raw.attendeeName,
    attendeeEmail: raw.attendeeEmail,
    status: raw.status,
    originalAmount,
    discountCode: raw.discountCode,
    discountAmount,
    totalAmount,
    currency: raw.currency || 'KES',
    expiresAt: raw.expiresAt,
    confirmedAt: raw.confirmedAt,
    seats: Array.isArray(raw.seats) ? raw.seats : [],
    announcements: Array.isArray(raw.announcements) ? raw.announcements : [],
  };
}

export const bookingService = {
  async holdSeats(payload: HoldSeatsRequest, idempotencyKey?: string): Promise<BookingItem> {
    const key = idempotencyKey || createIdempotencyKey();
    const { data } = await apiClient.post<RawBookingResponse>('/bookings/hold', payload, {
      headers: {
        'Idempotency-Key': key,
      },
    });
    return normalizeBooking(data);
  },

  async applyDiscount(bookingId: number | string, code: string): Promise<BookingItem> {
    const { data } = await apiClient.post<RawBookingResponse>(`/bookings/${bookingId}/apply-discount`, {
      code: code.trim().toUpperCase(),
    });
    return normalizeBooking(data);
  },

  async confirmBooking(bookingId: number | string): Promise<BookingItem> {
    const { data } = await apiClient.post<RawBookingResponse>(`/bookings/${bookingId}/confirm`);
    return normalizeBooking(data);
  },

  async releaseHold(bookingId: number | string): Promise<void> {
    await apiClient.delete(`/bookings/${bookingId}`);
  },

  async getMyBookings(): Promise<BookingItem[]> {
    try {
      const { data } = await apiClient.get<SpringPage<RawBookingResponse> | RawBookingResponse[]>('/bookings/me');
      return normalizePage(data).content.map(normalizeBooking);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        const { data } = await apiClient.get<SpringPage<RawBookingResponse> | RawBookingResponse[]>('/bookings/my');
        return normalizePage(data).content.map(normalizeBooking);
      }
      throw err;
    }
  },

  async recoverTicket(email: string, referenceCode: string): Promise<BookingItem> {
    const { data } = await apiClient.get<RawBookingResponse>('/bookings/recover', {
      params: { email: email.trim(), referenceCode: referenceCode.trim() },
    });
    return normalizeBooking(data);
  },

  async verifyBooking(referenceCode: string): Promise<BookingItem> {
    const { data } = await apiClient.get<RawBookingResponse>(`/bookings/verify/${encodeURIComponent(referenceCode.trim())}`);
    return normalizeBooking(data);
  },

  async getOrganizerCustomers(): Promise<OrganizerCustomersSummary> {
    const { data } = await apiClient.get<OrganizerCustomersSummary>('/organizer/customers');
    return data;
  },
};
