import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar, Loader2, Lock, MapPin, Radio, RefreshCw } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { HoldTimerPanel } from '../components/HoldTimerPanel';
import { SeatGrid } from '../components/SeatGrid';
import { TicketReceiptModal } from '../components/TicketReceiptModal';
import { useAuth } from '../context/AuthContext';
import { ApiError, createIdempotencyKey } from '../lib/axios';
import { formatCurrency, formatTimeRange } from '../lib/formatters';
import { bookingService } from '../services/bookingService';
import { eventService } from '../services/eventService';
import { seatService } from '../services/seatService';
import type { BookingItem, SeatItem } from '../types/api';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();

  const [selectedSeatIds, setSelectedSeatIds] = useState<Set<string>>(new Set());
  const [activeHold, setActiveHold] = useState<BookingItem | null>(null);
  const [receiptBooking, setReceiptBooking] = useState<BookingItem | null>(null);

  const [autoPoll, setAutoPoll] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isReleasing, setIsReleasing] = useState(false);

  const [conflictAlert, setConflictAlert] = useState<string | null>(null);
  const [errorAlert, setErrorAlert] = useState<{ message: string; status?: number } | null>(null);
  const [infoAlert, setInfoAlert] = useState<string | null>(null);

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
    setConflictAlert(null);
    setErrorAlert(null);
    setSelectedSeatIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleHoldSeats = async () => {
    if (!id || selectedSeats.length === 0) return;

    if (!isAuthenticated) {
      navigate('/login', { state: { from: `/events/${id}` } });
      return;
    }

    setIsHolding(true);
    setConflictAlert(null);
    setErrorAlert(null);
    setInfoAlert(null);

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
      await queryClient.invalidateQueries({ queryKey: ['seats', id] });
    } catch (err) {
      if (err instanceof ApiError && err.isConflict) {
        setConflictAlert(
          'Seat Lock Contention (409 Conflict): Another buyer acquired the distributed lock first. The live seat map has been refreshed.',
        );
        await queryClient.invalidateQueries({ queryKey: ['seats', id] });
      } else {
        setErrorAlert({
          message: err instanceof ApiError ? err.message : 'Failed to hold seats.',
          status: err instanceof ApiError ? err.status : undefined,
        });
      }
    } finally {
      setIsHolding(false);
    }
  };

  const handleConfirmHold = async () => {
    if (!activeHold) return;
    setIsConfirming(true);
    setErrorAlert(null);

    try {
      const confirmed = await bookingService.confirmBooking(activeHold.bookingId);
      setActiveHold(null);
      setReceiptBooking(confirmed);
      await queryClient.invalidateQueries({ queryKey: ['seats', id] });
      await queryClient.invalidateQueries({ queryKey: ['myBookings'] });
    } catch (err) {
      setErrorAlert({
        message: err instanceof ApiError ? err.message : 'Failed to confirm booking.',
        status: err instanceof ApiError ? err.status : undefined,
      });
    } finally {
      setIsConfirming(false);
    }
  };

  const handleReleaseHold = async () => {
    if (!activeHold) return;
    setIsReleasing(true);
    setErrorAlert(null);

    try {
      await bookingService.releaseHold(activeHold.bookingId);
      setActiveHold(null);
      setInfoAlert('Seat hold released. Seats are now available for other buyers.');
      await queryClient.invalidateQueries({ queryKey: ['seats', id] });
    } catch (err) {
      setErrorAlert({
        message: err instanceof ApiError ? err.message : 'Unable to release seat hold.',
        status: err instanceof ApiError ? err.status : undefined,
      });
    } finally {
      setIsReleasing(false);
    }
  };

  const handleHoldExpired = useCallback(() => {
    setActiveHold(null);
    setInfoAlert('Your 10-minute seat hold expired. The seat map has been refreshed.');
    void queryClient.invalidateQueries({ queryKey: ['seats', id] });
  }, [id, queryClient]);

  if (isLoadingEvent || isLoadingSeats) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-sm text-[#475569] shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#1041F0]" strokeWidth={1.75} />
          Loading event &amp; live seat map...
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
            onClick={() => void refetchSeats()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F6F8FC] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-[#1041F0] ${isRefreshingSeats ? 'animate-spin' : ''}`} strokeWidth={1.75} />
            Refresh Seats
          </button>
        </div>
      </div>

      {/* Event Header Card */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs">
        <div className="h-2 w-full" style={{ backgroundColor: event.themeColor || '#1041F0' }} />
        <div className="flex flex-wrap items-start justify-between gap-4 p-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs text-[#94A3B8]">EVENT #{event.id}</span>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                  event.status === 'PUBLISHED' ? 'bg-emerald-50 text-[#10B981]' : 'bg-amber-50 text-[#F59E0B]'
                }`}
              >
                {event.status}
              </span>
              {event.category ? (
                <span className="rounded-md bg-[#F6F8FC] px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                  {event.category}
                </span>
              ) : null}
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] sm:text-3xl">{event.title}</h1>
            {event.description ? <p className="max-w-3xl text-sm text-[#475569]">{event.description}</p> : null}
          </div>

          <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-4 text-xs text-[#475569]">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
              <span className="font-medium text-[#0F172A]">
                {venueLabel}
                {venueCity ? `, ${venueCity}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
              <span>{formatTimeRange(event.startTime || event.eventDate, event.endTime || event.endDate)}</span>
            </div>
          </div>
        </div>
      </div>

      {conflictAlert ? (
        <AlertBanner
          variant="conflict"
          httpStatus={409}
          title="409 Conflict — Seat Lock Contention"
          message={conflictAlert}
          onDismiss={() => setConflictAlert(null)}
        />
      ) : null}

      {errorAlert ? (
        <AlertBanner
          variant="error"
          httpStatus={errorAlert.status}
          title="Booking Error"
          message={errorAlert.message}
          onDismiss={() => setErrorAlert(null)}
        />
      ) : null}

      {infoAlert ? (
        <AlertBanner variant="info" title="Seat Map Notice" message={infoAlert} onDismiss={() => setInfoAlert(null)} />
      ) : null}

      {/* Main Split: Seat Map + Sticky Hold/Checkout Drawer */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <SeatGrid
            seats={seats}
            selectedSeatIds={selectedSeatIds}
            onToggleSeat={handleToggleSeat}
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
                onConfirm={() => void handleConfirmHold()}
                onRelease={() => void handleReleaseHold()}
                onExpired={handleHoldExpired}
              />
            ) : (
              <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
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

                      <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F6F8FC] p-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                          Idempotency-Key
                        </p>
                        <p className="mt-0.5 break-all font-mono text-[11px] text-[#0F172A]">
                          {idempotencyRef.current.key}
                        </p>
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
