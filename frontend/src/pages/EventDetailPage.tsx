import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Loader2, Lock, MapPin, Radio, RefreshCw, Ticket } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { HoldTimerPanel } from '../components/HoldTimerPanel';
import { SeatGrid } from '../components/SeatGrid';
import { TicketReceiptModal } from '../components/TicketReceiptModal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError, createIdempotencyKey } from '../lib/axios';
import { formatCurrency, formatTimeRange } from '../lib/formatters';
import { resolveEventBannerUrl } from '../lib/pexelsPresets';
import { bookingService } from '../services/bookingService';
import { eventService } from '../services/eventService';
import { seatService } from '../services/seatService';
import type { BookingItem, SeatItem } from '../types/api';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<string>>(new Set());
  const [activeTierFilter, setActiveTierFilter] = useState<string>('ALL');
  const [activeHold, setActiveHold] = useState<BookingItem | null>(null);
  const [receiptBooking, setReceiptBooking] = useState<BookingItem | null>(null);

  const [autoPoll, setAutoPoll] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [isApplyingDiscount, setIsApplyingDiscount] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isReleasing, setIsReleasing] = useState(false);

  const idempotencyRef = useRef<{ signature: string; key: string }>({
    signature: '',
    key: createIdempotencyKey(),
  });

  const selectionSignature = useMemo(
    () => Array.from(selectedSeatIds).sort().join(','),
    [selectedSeatIds],
  );

  useEffect(() => {
    if (selectionSignature !== idempotencyRef.current.signature) {
      idempotencyRef.current = {
        signature: selectionSignature,
        key: createIdempotencyKey(),
      };
    }
  }, [selectionSignature]);

  const {
    data: event,
    isLoading: isLoadingEvent,
    error: eventError,
  } = useQuery({
    queryKey: ['event', id],
    queryFn: () => eventService.getEventById(id!),
    enabled: Boolean(id),
  });

  const {
    data: seats = [],
    isLoading: isLoadingSeats,
    isFetching: isRefreshingSeats,
    refetch: refetchSeats,
  } = useQuery({
    queryKey: ['seats', id],
    queryFn: () => seatService.getSeatsByEvent(id!),
    enabled: Boolean(id),
    refetchInterval: autoPoll ? 4000 : false,
  });

  const { data: seatSummary } = useQuery({
    queryKey: ['seatSummary', id],
    queryFn: () => seatService.getSeatSummary(id!),
    enabled: Boolean(id),
    refetchInterval: autoPoll ? 4000 : false,
  });

  useEffect(() => {
    setSelectedSeatIds((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set<string>();
      for (const seat of seats) {
        if (prev.has(String(seat.id)) && seat.status === 'AVAILABLE') {
          next.add(String(seat.id));
        }
      }
      return next.size === prev.size ? prev : next;
    });
  }, [seats]);

  const selectedSeats = useMemo(
    () => seats.filter((s) => selectedSeatIds.has(String(s.id))),
    [seats, selectedSeatIds],
  );

  const selectedTotal = useMemo(
    () => selectedSeats.reduce((sum, s) => sum + Number(s.price || 0), 0),
    [selectedSeats],
  );

  const handleToggleSeat = (seat: SeatItem) => {
    if (activeHold || seat.status !== 'AVAILABLE') return;
    const key = String(seat.id);
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const invalidateSeatCaches = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['seats', id] }),
      queryClient.invalidateQueries({ queryKey: ['seatSummary', id] }),
      queryClient.invalidateQueries({ queryKey: ['events'] }),
    ]);
  };

  const handleHoldSeats = async () => {
    if (!id || selectedSeats.length === 0) return;

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    setIsHolding(true);
    try {
      const seatIds = selectedSeats.map((s) => s.id);
      const booking = await bookingService.holdSeats(
        {
          eventId: Number.isNaN(Number(id)) ? id : Number(id),
          seatIds,
        },
        idempotencyRef.current.key,
      );
      setActiveHold(booking);
      setSelectedSeatIds(new Set());
      showToast({
        variant: 'success',
        title: 'Seats Locked (10-Min Hold)',
        message: `Redis distributed lock acquired for ${booking.seats.length} seat(s).`,
      });
      await invalidateSeatCaches();
    } catch (err) {
      if (err instanceof ApiError && err.isConflict) {
        showToast({
          variant: 'error',
          title: '409 Conflict — Seat Lock Contention',
          message: 'Another buyer acquired the distributed lock first. Seat map refreshed.',
        });
        await invalidateSeatCaches();
      } else {
        showToast({
          variant: 'error',
          title: 'Hold Failed',
          message: err instanceof ApiError ? err.message : 'Failed to hold seats.',
        });
      }
    } finally {
      setIsHolding(false);
    }
  };

  const handleApplyDiscount = async (code: string) => {
    if (!activeHold) return;
    setIsApplyingDiscount(true);
    try {
      const updated = await bookingService.applyDiscount(activeHold.bookingId, code);
      setActiveHold(updated);
      showToast({
        variant: 'success',
        title: `Promo Applied: ${updated.discountCode}`,
        message: `Saved ${formatCurrency(updated.discountAmount)}. New total: ${formatCurrency(updated.totalAmount)}.`,
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Invalid Promo Code',
        message: err instanceof ApiError ? err.message : 'Could not apply discount code.',
      });
    } finally {
      setIsApplyingDiscount(false);
    }
  };

  const handleConfirmHold = async () => {
    if (!activeHold) return;
    setIsConfirming(true);
    try {
      const confirmed = await bookingService.confirmBooking(activeHold.bookingId);
      setActiveHold(null);
      setReceiptBooking(confirmed);
      showToast({
        variant: 'success',
        title: 'Official QR Ticket Issued!',
        message: `Reference ${confirmed.referenceCode} confirmed.`,
      });
      await invalidateSeatCaches();
      await queryClient.invalidateQueries({ queryKey: ['myBookings'] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Confirmation Failed',
        message: err instanceof ApiError ? err.message : 'Failed to confirm booking.',
      });
    } finally {
      setIsConfirming(false);
    }
  };

  const handleReleaseHold = async () => {
    if (!activeHold) return;
    setIsReleasing(true);
    try {
      await bookingService.releaseHold(activeHold.bookingId);
      setActiveHold(null);
      showToast({
        variant: 'info',
        title: 'Hold Released',
        message: 'Selected seats are available again.',
      });
      await invalidateSeatCaches();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Release Failed',
        message: err instanceof ApiError ? err.message : 'Unable to release seat hold.',
      });
    } finally {
      setIsReleasing(false);
    }
  };

  const handleHoldExpired = useCallback(() => {
    setActiveHold(null);
    showToast({
      variant: 'warning',
      title: 'Hold Expired',
      message: 'Your 10-minute seat hold expired. Seat map refreshed.',
    });
    void queryClient.invalidateQueries({ queryKey: ['seats', id] });
    void queryClient.invalidateQueries({ queryKey: ['seatSummary', id] });
  }, [id, queryClient, showToast]);

  if (isLoadingEvent || isLoadingSeats) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-sm text-[#475569] shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#1041F0]" strokeWidth={1.75} />
          Loading 3D arena &amp; live seat inventory...
        </div>
      </div>
    );
  }

  if (eventError || !event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <AlertBanner
          variant="error"
          title="Event Not Found"
          message={eventError instanceof ApiError ? eventError.message : 'The requested event could not be loaded.'}
        />
        <Link to="/" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#1041F0]">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to Events
        </Link>
      </div>
    );
  }

  const venueLabel = event.venueName || event.venue?.name || `Venue #${event.venueId ?? '—'}`;
  const venueCity = event.venueCity || event.venue?.city;
  const coverUrl = resolveEventBannerUrl(event.bannerUrl, event.category);
  const availableTotal = seatSummary?.availableSeats ?? seats.filter((s) => s.status === 'AVAILABLE').length;
  const totalSeats = seatSummary?.totalSeats ?? seats.length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] transition-colors hover:text-[#1041F0]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to All Events
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAutoPoll((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
              autoPoll
                ? 'border-[#10B981] bg-emerald-50 text-[#065F46]'
                : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${autoPoll ? 'animate-pulse text-[#10B981]' : ''}`} strokeWidth={1.75} />
            {autoPoll ? 'LIVE POLL: ON (4s)' : 'LIVE POLL: OFF'}
          </button>

          <button
            type="button"
            disabled={isRefreshingSeats}
            onClick={() => {
              void refetchSeats();
              void queryClient.invalidateQueries({ queryKey: ['seatSummary', id] });
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F6F8FC] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#1041F0] ${isRefreshingSeats ? 'animate-spin' : ''}`} strokeWidth={1.75} />
            Refresh Seats
          </button>
        </div>
      </div>

      {/* Rich Pexels Event Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-[#0B1536] text-white shadow-lg">
        <img src={coverUrl} alt={event.title} className="absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1536] via-[#0B1536]/85 to-[#1041F0]/40" />

        <div className="relative flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 font-mono text-[10px] font-bold backdrop-blur-xs">
                EVENT #{event.id}
              </span>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                  event.status === 'PUBLISHED' ? 'bg-[#10B981] text-white' : 'bg-amber-400 text-amber-950'
                }`}
              >
                {event.status}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3 py-0.5 font-mono text-[11px] font-bold text-emerald-300 backdrop-blur-xs">
                <Ticket className="h-3.5 w-3.5" strokeWidth={1.75} />
                {availableTotal} Seats Remaining of {totalSeats}
              </span>
            </div>
            <h1 className="text-2xl font-bold sm:text-4xl">{event.title}</h1>
            {event.description ? <p className="max-w-2xl text-sm text-slate-200">{event.description}</p> : null}
          </div>

          <div className="space-y-1.5 rounded-2xl border border-white/15 bg-white/10 p-4 text-xs backdrop-blur-md">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-blue-300" strokeWidth={1.75} />
              <span className="font-semibold">
                {venueLabel}
                {venueCity ? `, ${venueCity}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 text-slate-200">
              <Calendar className="h-4 w-4 text-blue-300" strokeWidth={1.75} />
              <span>{formatTimeRange(event.startTime || event.eventDate, event.endTime || event.endDate)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Tier Filter Pills */}
      {seatSummary && seatSummary.tiers.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#E2E8F0] bg-white p-3.5 shadow-xs">
          <button
            type="button"
            onClick={() => setActiveTierFilter('ALL')}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
              activeTierFilter === 'ALL'
                ? 'border-[#1041F0] bg-[#1041F0] text-white shadow-xs'
                : 'border-[#E2E8F0] bg-[#F6F8FC] text-[#475569] hover:text-[#0F172A]'
            }`}
          >
            All Tiers ({availableTotal} left)
          </button>

          {seatSummary.tiers.map((tier) => (
            <button
              key={tier.section}
              type="button"
              onClick={() => setActiveTierFilter(tier.section)}
              className={`rounded-xl border px-3.5 py-2 text-left text-xs font-semibold transition-all ${
                activeTierFilter === tier.section
                  ? 'border-[#1041F0] bg-[#1041F0] text-white shadow-xs'
                  : 'border-[#E2E8F0] bg-[#F6F8FC] text-[#0F172A] hover:border-slate-300'
              }`}
            >
              <span>{tier.section.replace('_', ' ')}</span>
              <span
                className={`ml-2 font-mono text-[11px] ${
                  activeTierFilter === tier.section ? 'text-blue-100' : 'text-[#10B981]'
                }`}
              >
                • {tier.available} left
              </span>
              <span
                className={`ml-1.5 font-mono text-[10px] ${
                  activeTierFilter === tier.section ? 'text-blue-200' : 'text-[#94A3B8]'
                }`}
              >
                ({formatCurrency(tier.minPrice)})
              </span>
            </button>
          ))}
        </div>
      ) : null}

      {/* Main Split: 3D Seat Map + Sticky Hold/Checkout Drawer */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <SeatGrid
            seats={seats}
            selectedSeatIds={selectedSeatIds}
            onToggleSeat={handleToggleSeat}
            activeTierFilter={activeTierFilter}
            disabled={Boolean(activeHold)}
          />
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 space-y-4">
            {activeHold ? (
              <HoldTimerPanel
                booking={activeHold}
                idempotencyKey={idempotencyRef.current.key}
                isConfirming={isConfirming}
                isReleasing={isReleasing}
                isApplyingDiscount={isApplyingDiscount}
                onApplyDiscount={(code) => void handleApplyDiscount(code)}
                onConfirm={() => void handleConfirmHold()}
                onRelease={() => void handleReleaseHold()}
                onExpired={handleHoldExpired}
              />
            ) : (
              <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-lg">
                <div className="border-b border-[#E2E8F0] pb-3">
                  <h2 className="text-base font-bold text-[#0F172A]">Checkout &amp; Seat Hold</h2>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    Select available seats to acquire an atomic 10-minute Redis lock.
                  </p>
                </div>

                {selectedSeats.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F6F8FC] p-6 text-center">
                    <p className="text-xs font-semibold text-[#475569]">No seats selected</p>
                    <p className="mt-1 text-[11px] text-[#94A3B8]">Click green AVAILABLE seats on the map.</p>
                  </div>
                ) : (
                  <>
                    <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                      {selectedSeats.map((seat) => (
                        <div
                          key={seat.id}
                          className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-mono font-bold text-[#0F172A]">
                              {seat.rowLabel ? `${seat.rowLabel}-` : ''}
                              {seat.seatNumber}
                            </span>
                            <span className="ml-2 rounded bg-[#1041F0]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#1041F0]">
                              {seat.section || seat.seatType || 'STANDARD'}
                            </span>
                          </div>
                          <span className="font-mono font-semibold text-[#0F172A]">
                            {formatCurrency(seat.price)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-[#E2E8F0] pt-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-[#475569]">
                          Total ({selectedSeats.length} seat{selectedSeats.length > 1 ? 's' : ''})
                        </span>
                        <span className="font-mono text-lg font-bold text-[#1041F0]">
                          {formatCurrency(selectedTotal)}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                <button
                  type="button"
                  disabled={selectedSeats.length === 0 || isHolding}
                  onClick={() => void handleHoldSeats()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0B32C4] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isHolding ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <Lock className="h-4 w-4" strokeWidth={1.75} />
                  )}
                  {isHolding
                    ? 'Acquiring Redis Lock...'
                    : isAuthenticated
                      ? 'Reserve Seats (10-Min Hold)'
                      : 'Sign In to Hold Seats'}
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {receiptBooking ? (
        <TicketReceiptModal booking={receiptBooking} onClose={() => setReceiptBooking(null)} />
      ) : null}
    </div>
  );
}
