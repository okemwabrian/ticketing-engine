import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, Loader2, Megaphone, QrCode, RefreshCw, Ticket, Trash2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { TicketReceiptModal } from '../components/TicketReceiptModal';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/axios';
import { formatCountdown, formatCurrency, formatEventDate } from '../lib/formatters';
import { bookingService } from '../services/bookingService';
import { eventService } from '../services/eventService';
import type { AnnouncementItem, BookingItem } from '../types/api';

type BookingTab = 'CONFIRMED' | 'PENDING' | 'HISTORY';

export function MyBookingsPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<BookingTab>('CONFIRMED');
  const [selectedReceipt, setSelectedReceipt] = useState<BookingItem | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const {
    data: bookings = [],
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['myBookings'],
    queryFn: () => bookingService.getMyBookings(),
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const confirmedEventIds = useMemo(() => {
    const ids = new Set<string>();
    for (const b of bookings) {
      if (b.status === 'CONFIRMED' && b.eventId) {
        ids.add(String(b.eventId));
      }
    }
    return Array.from(ids);
  }, [bookings]);

  const announcementQueries = useQueries({
    queries: confirmedEventIds.map((eventId) => ({
      queryKey: ['announcements', eventId],
      queryFn: () => eventService.getAnnouncements(eventId),
    })),
  });

  const announcementsByEvent = useMemo(() => {
    const map: Record<string, AnnouncementItem[]> = {};
    confirmedEventIds.forEach((eid, idx) => {
      map[eid] = announcementQueries[idx]?.data ?? [];
    });
    return map;
  }, [confirmedEventIds, announcementQueries]);

  const counts = useMemo(() => {
    return bookings.reduce(
      (acc, b) => {
        if (b.status === 'CONFIRMED') acc.confirmed += 1;
        else if (b.status === 'PENDING') acc.pending += 1;
        else acc.history += 1;
        return acc;
      },
      { confirmed: 0, pending: 0, history: 0 },
    );
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (activeTab === 'CONFIRMED') return b.status === 'CONFIRMED';
      if (activeTab === 'PENDING') return b.status === 'PENDING';
      return b.status === 'EXPIRED' || b.status === 'CANCELLED';
    });
  }, [bookings, activeTab]);

  const handleConfirm = async (bookingId: number | string) => {
    setActionId(String(bookingId));
    try {
      const updated = await bookingService.confirmBooking(bookingId);
      showToast({
        variant: 'success',
        title: 'Ticket Confirmed!',
        message: `Reference ${updated.referenceCode} issued.`,
      });
      setSelectedReceipt(updated);
      setActiveTab('CONFIRMED');
      await queryClient.invalidateQueries({ queryKey: ['myBookings'] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Confirmation Failed',
        message: err instanceof ApiError ? err.message : 'Failed to confirm booking.',
      });
    } finally {
      setActionId(null);
    }
  };

  const handleRelease = async (bookingId: number | string) => {
    setActionId(String(bookingId));
    try {
      await bookingService.releaseHold(bookingId);
      showToast({
        variant: 'info',
        title: 'Hold Released',
        message: `Hold #${bookingId} has been cancelled.`,
      });
      await queryClient.invalidateQueries({ queryKey: ['myBookings'] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Release Failed',
        message: err instanceof ApiError ? err.message : 'Unable to release hold.',
      });
    } finally {
      setActionId(null);
    }
  };

  const tabClass = (tab: BookingTab) =>
    `rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
      activeTab === tab
        ? 'border-[#1041F0] bg-[#1041F0] text-white'
        : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
    }`;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] sm:text-3xl">My Tickets &amp; Orders</h1>
          <p className="mt-1 text-sm text-[#475569]">
            Access scannable QR tickets, download official receipts, and view organizer updates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] shadow-xs hover:bg-[#F6F8FC] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-[#1041F0] ${isFetching ? 'animate-spin' : ''}`} strokeWidth={1.75} />
          Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setActiveTab('CONFIRMED')} className={tabClass('CONFIRMED')}>
          Confirmed Tickets ({counts.confirmed})
        </button>
        <button type="button" onClick={() => setActiveTab('PENDING')} className={tabClass('PENDING')}>
          Active Holds ({counts.pending})
        </button>
        <button type="button" onClick={() => setActiveTab('HISTORY')} className={tabClass('HISTORY')}>
          Expired / Cancelled ({counts.history})
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((idx) => (
            <div key={idx} className="h-36 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white p-6" />
          ))}
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center shadow-xs">
          <Ticket className="mx-auto h-10 w-10 text-[#94A3B8]" strokeWidth={1.75} />
          <h2 className="mt-3 text-base font-bold text-[#0F172A]">No bookings in this view</h2>
          <p className="mt-1 text-sm text-[#475569]">Browse live events to reserve seats and issue QR tickets.</p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B32C4]"
          >
            Discover Events
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const isConfirmed = booking.status === 'CONFIRMED';
            const isPending = booking.status === 'PENDING';
            const remainingSec = booking.expiresAt
              ? Math.max(0, Math.floor((new Date(booking.expiresAt).getTime() - nowMs) / 1000))
              : 0;
            const isBusy = actionId === String(booking.bookingId);
            const ref = booking.referenceCode || `EP-2026-${String(booking.bookingId).padStart(5, '0')}`;
            const verifyUrl = `${window.location.origin}/verify/${encodeURIComponent(ref)}`;

            // Filter announcements matching ALL, the user's seat sections, or seat numbers
            const seatTiers = new Set(booking.seats.map((s) => (s.seatType || s.section || '').toUpperCase()));
            const seatNumbers = new Set(booking.seats.map((s) => String(s.seatNumber).toUpperCase()));
            const eventAnns = (booking.eventId ? announcementsByEvent[String(booking.eventId)] : []) ?? [];
            const relevantAnns = eventAnns.filter((ann) => {
              const target = (ann.targetSection || 'ALL').toUpperCase();
              return target === 'ALL' || seatTiers.has(target) || seatNumbers.has(target);
            });

            return (
              <div
                key={booking.bookingId}
                className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs transition-all hover:border-slate-300"
              >
                <div className="flex flex-col justify-between gap-6 p-6 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1 space-y-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-xs text-[#94A3B8]">{ref}</span>
                      <span
                        className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                          isConfirmed
                            ? 'bg-emerald-50 text-[#10B981]'
                            : isPending
                              ? 'bg-amber-50 text-[#F59E0B]'
                              : 'bg-slate-100 text-[#64748B]'
                        }`}
                      >
                        {booking.status}
                      </span>
                      {isPending && booking.expiresAt ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
                          <Clock className="h-3 w-3" strokeWidth={1.75} />
                          {formatCountdown(remainingSec)}
                        </span>
                      ) : null}
                    </div>

                    <h2 className="text-lg font-bold text-[#0F172A]">
                      {booking.eventTitle || `Event #${booking.eventId ?? '—'}`}
                    </h2>
                    {booking.eventDate ? (
                      <p className="text-xs text-[#475569]">
                        {formatEventDate(booking.eventDate)}
                        {booking.venueName ? ` • ${booking.venueName}` : ''}
                      </p>
                    ) : null}

                    <div className="flex flex-wrap gap-2">
                      {booking.seats.map((seat, idx) => (
                        <span
                          key={`${booking.bookingId}-${seat.seatId ?? idx}`}
                          className="rounded-lg border border-[#E2E8F0] bg-[#F6F8FC] px-2.5 py-1 font-mono text-xs text-[#0F172A]"
                        >
                          {seat.rowLabel ? `${seat.rowLabel}-` : ''}
                          {seat.seatNumber} • {seat.seatType || seat.section || 'SEAT'} ({formatCurrency(seat.price)})
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-4 pt-1 text-xs text-[#475569]">
                      <span>
                        Total:{' '}
                        <strong className="font-mono text-sm text-[#1041F0]">
                          {formatCurrency(booking.totalAmount)}
                        </strong>
                      </span>
                      {booking.eventId ? (
                        <Link
                          to={`/events/${booking.eventId}`}
                          className="font-semibold text-[#1041F0] hover:underline"
                        >
                          View Event Seat Map →
                        </Link>
                      ) : null}
                    </div>
                  </div>

                  {isConfirmed ? (
                    <div className="flex shrink-0 items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F6F8FC] p-3.5">
                      <div className="rounded-lg bg-white p-1.5 shadow-2xs">
                        <QRCodeSVG value={verifyUrl} size={64} level="M" fgColor="#0B1536" />
                      </div>
                      <div className="space-y-2">
                        <p className="font-mono text-[11px] font-semibold text-[#475569]">{ref}</p>
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(booking)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1041F0] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B32C4]"
                        >
                          <QrCode className="h-3.5 w-3.5" strokeWidth={1.75} />
                          View QR &amp; Receipt
                        </button>
                      </div>
                    </div>
                  ) : isPending ? (
                    <div className="flex shrink-0 flex-col gap-2 sm:w-52">
                      <button
                        type="button"
                        disabled={isBusy || remainingSec <= 0}
                        onClick={() => void handleConfirm(booking.bookingId)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B32C4] disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        )}
                        Complete Checkout
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRelease(booking.bookingId)}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#475569] hover:border-rose-300 hover:bg-[#FFF1F2] hover:text-[#E11D48] disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Cancel Hold
                      </button>
                    </div>
                  ) : null}
                </div>

                {/* Live Organizer Announcements for this Ticket */}
                {isConfirmed && relevantAnns.length > 0 ? (
                  <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
                    <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#1041F0] uppercase">
                      <Megaphone className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Organizer Announcements
                    </p>
                    <div className="mt-2 space-y-2">
                      {relevantAnns.map((ann) => (
                        <div key={ann.id} className="rounded-xl border border-[#E2E8F0] bg-white p-3 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#0F172A]">{ann.title}</span>
                            <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1041F0]">
                              {ann.targetSection}
                            </span>
                          </div>
                          <p className="mt-1 text-[#475569]">{ann.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {selectedReceipt ? (
        <TicketReceiptModal booking={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      ) : null}
    </div>
  );
}
