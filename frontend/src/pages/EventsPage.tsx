import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Layers, MapPin, Search, ShieldCheck, Ticket } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { ApiError } from '../lib/axios';
import { formatTimeRange } from '../lib/formatters';
import { DEFAULT_PEXELS_EVENT_IMAGE, resolveEventBannerUrl } from '../lib/pexelsPresets';
import { eventService } from '../services/eventService';
import { seatService } from '../services/seatService';
import type { EventItem } from '../types/api';

const CATEGORIES = [
  'All',
  'Conference & Training',
  'Music',
  'Business & Networking',
  'Festival',
  'Sports & Fitness',
  'Theatre & Comedy',
] as const;

export function EventsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const pageSize = 9;

  const {
    data: eventsPage,
    isLoading,
    isFetching,
    error,
  } = useQuery({
    queryKey: ['events', page, pageSize],
    queryFn: () => eventService.getEvents(page, pageSize),
  });

  const events = eventsPage?.content ?? [];
  const totalPages = Math.max(1, eventsPage?.totalPages ?? 1);
  const totalElements = eventsPage?.totalElements ?? 0;

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (selectedCategory !== 'All' && (ev.category || '') !== selectedCategory) {
        return false;
      }
      if (!query) return true;
      const venueText = `${ev.venueName ?? ''} ${ev.venueCity ?? ''} ${ev.venue?.name ?? ''} ${ev.venue?.city ?? ''}`;
      return (
        ev.title.toLowerCase().includes(query) ||
        (ev.description || '').toLowerCase().includes(query) ||
        venueText.toLowerCase().includes(query)
      );
    });
  }, [events, searchQuery, selectedCategory]);

  const handlePrefetchEvent = (ev: EventItem) => {
    void queryClient.prefetchQuery({
      queryKey: ['event', String(ev.id)],
      queryFn: () => eventService.getEventById(ev.id),
    });
    void queryClient.prefetchQuery({
      queryKey: ['seats', String(ev.id)],
      queryFn: () => seatService.getSeatsByEvent(ev.id),
    });
    void queryClient.prefetchQuery({
      queryKey: ['seatSummary', String(ev.id)],
      queryFn: () => seatService.getSeatSummary(ev.id),
    });
  };

  return (
    <div>
      {/* 3D Layered Midnight Navy Hero with Floating Glassmorphic Depth Cards */}
      <section className="relative overflow-hidden bg-[#0B1536] px-4 py-14 text-white sm:px-6 lg:px-8">
        <img
          src={DEFAULT_PEXELS_EVENT_IMAGE}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0B1536] via-[#0B1536]/90 to-[#1041F0]/45" />

        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 font-mono text-[11px] font-semibold text-blue-200 backdrop-blur-md">
              3D ARENA SEAT MAPS • INSTANT QR &amp; BARCODE PASSES
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
              Discover live events &amp; book seats in real time
            </h1>
            <p className="max-w-xl text-sm text-slate-300 sm:text-base">
              High-concurrency ticketing built for concerts, conferences, and festivals with live tier availability across VVIP, VIP, Standard, Early Bird, and At Gate.
            </p>

            <div className="relative max-w-xl">
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events by title, city, or venue..."
                className="w-full rounded-2xl border border-white/20 bg-white/95 py-3.5 pr-4 pl-11 text-sm text-[#0F172A] placeholder-[#94A3B8] shadow-xl backdrop-blur-md outline-none focus:ring-2 focus:ring-[#1041F0]"
              />
            </div>
          </div>

          <div className="hidden grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-5 lg:grid">
            <Tilt3DCard maxTilt={9} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div style={{ transform: 'translateZ(20px)' }} className="space-y-1.5">
                <Ticket className="h-5 w-5 text-emerald-300" strokeWidth={1.75} />
                <p className="text-sm font-bold text-white">5 Ticket Tiers</p>
                <p className="text-xs text-blue-100/80">Filter live remaining seats by VVIP, VIP, Standard, Early Bird &amp; At Gate.</p>
              </div>
            </Tilt3DCard>
            <Tilt3DCard maxTilt={9} className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div style={{ transform: 'translateZ(20px)' }} className="space-y-1.5">
                <ShieldCheck className="h-5 w-5 text-blue-300" strokeWidth={1.75} />
                <p className="text-sm font-bold text-white">Verified Passes</p>
                <p className="text-xs text-blue-100/80">Official scannable QR + Code-128 barcode receipts on every booking.</p>
              </div>
            </Tilt3DCard>
            <Tilt3DCard maxTilt={9} className="col-span-2 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md">
              <div style={{ transform: 'translateZ(20px)' }} className="flex items-center justify-between">
                <div>
                  <p className="font-mono text-[11px] text-blue-200 uppercase">Atomic Concurrency</p>
                  <p className="text-sm font-bold text-white">Redis Locks + Optimistic Locking</p>
                </div>
                <Layers className="h-6 w-6 text-blue-300" strokeWidth={1.75} />
              </div>
            </Tilt3DCard>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Floating Category Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold shadow-2xs transition-all hover:-translate-y-0.5 ${
                  selectedCategory === category
                    ? 'border-[#1041F0] bg-[#1041F0] text-white shadow-sm'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-slate-300 hover:text-[#0F172A]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {isFetching && !isLoading ? (
            <span className="font-mono text-xs text-[#94A3B8]">Syncing...</span>
          ) : null}
        </div>

        {error ? (
          <AlertBanner
            variant="error"
            title="Unable to Load Events"
            message={error instanceof ApiError ? error.message : 'Failed to load events.'}
          />
        ) : null}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div key={idx} className="h-96 animate-pulse overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white">
                <div className="h-44 bg-slate-200" />
                <div className="space-y-3 p-6">
                  <div className="h-5 w-3/4 rounded bg-slate-200" />
                  <div className="h-4 w-full rounded bg-slate-100" />
                  <div className="h-10 w-full rounded-xl bg-slate-200" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center shadow-xs">
            <p className="text-base font-bold text-[#0F172A]">No matching events found</p>
            <p className="mt-1 text-sm text-[#475569]">
              Try clearing your search or category filter, or publish an event in Organizer Studio.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((ev) => {
              const venueName = ev.venueName || ev.venue?.name || `Venue #${ev.venueId ?? '—'}`;
              const venueCity = ev.venueCity || ev.venue?.city;
              const coverUrl = resolveEventBannerUrl(ev.bannerUrl, ev.category);
              const available = ev.availableSeats ?? 0;
              const total = ev.totalSeats ?? 0;

              return (
                <Tilt3DCard
                  key={ev.id}
                  maxTilt={6}
                  className="rounded-2xl border border-[#E2E8F0] bg-white shadow-xs transition-shadow duration-300 hover:border-[#1041F0]/35 hover:shadow-[0_24px_45px_-15px_rgba(16,65,240,0.25)]"
                >
                  <article
                    onMouseEnter={() => handlePrefetchEvent(ev)}
                    className="group flex h-full flex-col justify-between overflow-hidden rounded-2xl"
                  >
                    <div>
                      <div className="relative h-44 overflow-hidden bg-[#0B1536]">
                        <img
                          src={coverUrl}
                          alt={ev.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1536]/85 via-transparent to-transparent" />
                        <div
                          style={{ transform: 'translateZ(24px)' }}
                          className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2"
                        >
                          <span className="rounded-full bg-white/95 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0B1536] shadow-sm">
                            {ev.category || ev.locationType || 'LIVE EVENT'}
                          </span>
                          <span
                            className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold shadow-sm ${
                              ev.status === 'PUBLISHED'
                                ? 'bg-[#10B981] text-white'
                                : ev.status === 'CANCELLED'
                                  ? 'bg-[#E11D48] text-white'
                                  : 'bg-amber-400 text-amber-950'
                            }`}
                          >
                            {ev.status}
                          </span>
                        </div>

                        {total > 0 ? (
                          <div
                            style={{ transform: 'translateZ(24px)' }}
                            className="absolute bottom-3 left-3 rounded-full border border-white/25 bg-[#0B1536]/85 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300 backdrop-blur-md"
                          >
                            {available} of {total} seats left
                          </div>
                        ) : null}
                      </div>

                      <div className="p-6">
                        <h2 className="text-lg font-bold text-[#0F172A] transition-colors group-hover:text-[#1041F0]">
                          {ev.title}
                        </h2>
                        <p className="mt-1.5 line-clamp-2 text-sm text-[#475569]">
                          {ev.description || 'Live ticketed event backed by EventPulse.'}
                        </p>

                        <div className="mt-4 space-y-2 border-t border-[#E2E8F0] pt-4 text-xs text-[#475569]">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#1041F0]" strokeWidth={1.75} />
                            <span className="truncate">
                              {venueName}
                              {venueCity ? ` • ${venueCity}` : ''}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#1041F0]" strokeWidth={1.75} />
                            <span>{formatTimeRange(ev.startTime || ev.eventDate, ev.endTime || ev.endDate)}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="px-6 pb-6">
                      <Link
                        to={`/events/${ev.id}`}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B32C4]"
                      >
                        Get Tickets
                        <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                      </Link>
                    </div>
                  </article>
                </Tilt3DCard>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3 text-xs text-[#475569] shadow-xs">
          <span className="font-mono">
            Page {page + 1} of {totalPages} • {totalElements} event(s)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 0 || isLoading}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold text-[#0F172A] transition-colors hover:bg-[#F6F8FC] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
              Previous
            </button>
            <button
              type="button"
              disabled={page + 1 >= totalPages || isLoading}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold text-[#0F172A] transition-colors hover:bg-[#F6F8FC] disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
