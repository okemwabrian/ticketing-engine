import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  Copy,
  ExternalLink,
  Flame,
  Loader2,
  Lock,
  MapPin,
  Radio,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Video,
  X,
  ZoomIn,
} from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { HoldTimerPanel } from '../components/HoldTimerPanel';
import { SeatGrid } from '../components/SeatGrid';
import { TicketReceiptModal } from '../components/TicketReceiptModal';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError, createIdempotencyKey } from '../lib/axios';
import { formatCurrency, formatTimeRange } from '../lib/formatters';
import { resolveEventBannerUrl } from '../lib/pexelsPresets';
import { bookingService } from '../services/bookingService';
import { eventService } from '../services/eventService';
import { organizerService } from '../services/organizerService';
import { seatService } from '../services/seatService';
import type { BookingItem, SeatItem } from '../types/api';

function resolveThemeStyle(themeColor?: string): { bg: string; isLight: boolean; border: string } {
  const hex = (themeColor || '#1041F0').toUpperCase();
  if (hex === '#FFFFFF' || hex === '#F8FAFC') {
    return { bg: '#FFFFFF', isLight: true, border: 'border-[#E2E8F0]' };
  }
  if (hex === '#0A0A0A' || hex === '#000000') {
    return { bg: '#0A0A0A', isLight: false, border: 'border-white/15' };
  }
  return { bg: hex, isLight: false, border: 'border-white/15' };
}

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
  const [posterZoomOpen, setPosterZoomOpen] = useState(false);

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

  const { data: eventOrganizer } = useQuery({
    queryKey: ['eventOrganizer', id],
    queryFn: () => organizerService.getEventOrganizer(id!),
    enabled: Boolean(id),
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
      queryClient.invalidateQueries({ queryKey: ['event', id] }),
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
  const posterUrl = resolveEventBannerUrl(event.posterUrl || event.bannerUrl, event.category);
  const availableTotal = seatSummary?.availableSeats ?? seats.filter((s) => s.status === 'AVAILABLE').length;
  const totalSeats = seatSummary?.totalSeats ?? seats.length;
  const theme = resolveThemeStyle(event.themeColor);
  const showStreamSection = event.hasLiveStream || event.locationType === 'ONLINE' || event.locationType === 'HYBRID';

  return (
    <div>
      {/* Custom Theme Event Hero Banner with Floating Flier/Poster */}
      <section
        style={{ backgroundColor: theme.bg }}
        className={`relative overflow-hidden border-b ${theme.border} ${theme.isLight ? 'text-[#0F172A]' : 'text-white'}`}
      >
        {!theme.isLight ? (
          <>
            <img src={posterUrl} alt="" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 blur-sm" />
            <div
              className="pointer-events-none absolute inset-0"
              style={{ background: `linear-gradient(120deg, ${theme.bg}F2 35%, ${theme.bg}B8 100%)` }}
            />
          </>
        ) : null}

        <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <Link
              to="/"
              className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors ${
                theme.isLight ? 'text-[#475569] hover:text-[#1041F0]' : 'text-white/80 hover:text-white'
              }`}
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
                    ? 'border-[#10B981] bg-emerald-500 text-white'
                    : theme.isLight
                      ? 'border-[#E2E8F0] bg-[#F6F8FC] text-[#475569]'
                      : 'border-white/20 bg-white/10 text-white backdrop-blur-xs'
                }`}
              >
                <Radio className={`h-3.5 w-3.5 ${autoPoll ? 'animate-pulse' : ''}`} strokeWidth={1.75} />
                {autoPoll ? 'LIVE POLL: ON (4s)' : 'LIVE POLL: OFF'}
              </button>

              <button
                type="button"
                disabled={isRefreshingSeats}
                onClick={() => {
                  void refetchSeats();
                  void queryClient.invalidateQueries({ queryKey: ['seatSummary', id] });
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
                  theme.isLight
                    ? 'border-[#E2E8F0] bg-[#F6F8FC] text-[#0F172A]'
                    : 'border-white/20 bg-white/10 text-white backdrop-blur-xs hover:bg-white/20'
                }`}
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingSeats ? 'animate-spin' : ''}`} strokeWidth={1.75} />
                Refresh Seats
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2">
                {event.isFlashSale ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-0.5 font-mono text-[11px] font-bold text-amber-950">
                    <Flame className="h-3.5 w-3.5" strokeWidth={2} />
                    {event.flashSaleLabel || 'FLASH SALE'}
                  </span>
                ) : null}
                {event.category ? (
                  <span
                    className={`rounded-full px-3 py-0.5 font-mono text-[11px] font-semibold ${
                      theme.isLight ? 'bg-[#F6F8FC] text-[#475569]' : 'bg-white/15 text-white'
                    }`}
                  >
                    {event.category}
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981] px-3 py-0.5 font-mono text-[11px] font-bold text-white">
                  <Ticket className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {availableTotal} of {totalSeats} Seats Remaining
                </span>
              </div>

              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">{event.title}</h1>
              {event.description ? (
                <p className={`max-w-2xl text-sm sm:text-base ${theme.isLight ? 'text-[#475569]' : 'text-white/85'}`}>
                  {event.description}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-4 pt-2 text-xs sm:text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 opacity-80" strokeWidth={1.75} />
                  <span className="font-medium">
                    {formatTimeRange(event.startTime || event.eventDate, event.endTime || event.endDate)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 opacity-80" strokeWidth={1.75} />
                  <span className="font-medium">
                    {event.locationType === 'ONLINE'
                      ? 'Online Event'
                      : `${venueLabel}${venueCity ? `, ${venueCity}` : ''}`}
                  </span>
                </div>
              </div>

              {eventOrganizer ? (
                <div
                  className={`mt-2 inline-flex items-center gap-2.5 rounded-xl border px-3 py-2 text-xs ${
                    theme.isLight
                      ? 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A]'
                      : 'border-white/20 bg-white/10 text-white backdrop-blur-xs'
                  }`}
                >
                  {eventOrganizer.logoUrl ? (
                    <img
                      src={eventOrganizer.logoUrl}
                      alt={eventOrganizer.organizationName}
                      className="h-7 w-7 rounded-lg border border-white/20 object-cover"
                    />
                  ) : null}
                  <div>
                    <p className="flex items-center gap-1.5 font-semibold">
                      <span>Hosted by {eventOrganizer.organizationName}</span>
                      {eventOrganizer.verified ? (
                        <ShieldCheck
                          className={`h-3.5 w-3.5 ${theme.isLight ? 'text-emerald-600' : 'text-emerald-300'}`}
                          strokeWidth={2}
                        />
                      ) : null}
                    </p>
                    {eventOrganizer.location ? (
                      <p className={`text-[11px] ${theme.isLight ? 'text-[#64748B]' : 'text-white/75'}`}>
                        {eventOrganizer.location}, {eventOrganizer.country}
                      </p>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Floating Event Poster / Flier Card with Click-to-Zoom */}
            <div className="flex justify-center lg:col-span-4 lg:justify-end">
              <Tilt3DCard maxTilt={8} className="w-56 sm:w-64">
                <button
                  type="button"
                  onClick={() => setPosterZoomOpen(true)}
                  className="group relative block w-full overflow-hidden rounded-2xl border-2 border-white/25 bg-[#0B1536] shadow-2xl"
                >
                  <img
                    src={posterUrl}
                    alt={`${event.title} poster`}
                    className="aspect-[4/5] w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 font-mono text-[10px] font-semibold text-white backdrop-blur-xs">
                    <ZoomIn className="h-3 w-3" strokeWidth={1.75} />
                    Zoom Flier
                  </span>
                </button>
              </Tilt3DCard>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Live Stream / Zoom / Google Meet Card */}
        {showStreamSection ? (
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#1041F0]/25 bg-white p-5 shadow-xs sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1041F0]/10 text-[#1041F0]">
                <Video className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-[#0F172A]">Live Stream &amp; Virtual Access</h2>
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[10px] font-bold text-[#1041F0]">
                    {(event.streamPlatform || 'VIRTUAL').replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#475569]">
                  {event.streamUrl
                    ? 'Your ticket grants access to this live stream. Join directly or copy the link below.'
                    : 'Purchase and confirm a ticket to unlock the private Zoom / Google Meet stream link.'}
                </p>
              </div>
            </div>

            {event.streamUrl ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard.writeText(event.streamUrl!);
                    showToast({ variant: 'info', title: 'Stream Link Copied', message: event.streamUrl! });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
                >
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Copy Link
                </button>
                <a
                  href={event.streamUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1041F0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B32C4]"
                >
                  Join Live Stream
                  <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                </a>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 font-mono text-xs font-semibold text-[#475569]">
                <Lock className="h-3.5 w-3.5 text-[#94A3B8]" strokeWidth={1.75} />
                Ticket Holders Only
              </span>
            )}
          </div>
        ) : null}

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
                    <h2 className="text-base font-bold text-[#0F172A]">Tickets</h2>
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
      </div>

      {/* Poster Zoom Modal */}
      {posterZoomOpen ? (
        <div
          onClick={() => setPosterZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
        >
          <div className="relative max-h-[90vh] max-w-lg overflow-hidden rounded-2xl shadow-2xl">
            <button
              type="button"
              onClick={() => setPosterZoomOpen(false)}
              className="absolute top-3 right-3 rounded-full bg-black/70 p-2 text-white hover:bg-black"
              aria-label="Close zoomed poster"
            >
              <X className="h-4 w-4" strokeWidth={1.75} />
            </button>
            <img src={posterUrl} alt={event.title} className="max-h-[85vh] w-full object-contain" />
          </div>
        </div>
      ) : null}

      {receiptBooking ? (
        <TicketReceiptModal booking={receiptBooking} organizer={eventOrganizer} onClose={() => setReceiptBooking(null)} />
      ) : null}
    </div>
  );
}
