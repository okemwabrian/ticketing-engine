import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, ChevronLeft, ChevronRight, Flame, MapPin, Radio, Sparkles, Video } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { ApiError } from '../lib/axios';
import { formatCurrency, formatEventDate } from '../lib/formatters';
import { resolveEventBannerUrl } from '../lib/pexelsPresets';
import { eventService } from '../services/eventService';
import { seatService } from '../services/seatService';
import type { EventItem } from '../types/api';

const SIDEBAR_CATEGORIES = [
  'All categories',
  'Music',
  'Comedy',
  'Festival',
  'Sports',
  'Arts & theatre',
  'Nightlife',
  'Food & drink',
  'Wellness',
  'Conference',
] as const;

const PRICE_OPTIONS = [
  { value: 'ANY', label: 'Any price' },
  { value: 'FREE', label: 'Free' },
  { value: 'UNDER_2000', label: 'Under KES 2,000' },
  { value: '2000_TO_5000', label: 'KES 2,000 - KES 5,000' },
  { value: 'OVER_5000', label: 'KES 5,000+' },
] as const;

const QUICK_TIME_PILLS = [
  { id: 'ALL', label: 'All' },
  { id: 'FLASH_SALE', label: 'Flash Sale' },
  { id: 'TONIGHT', label: 'Tonight' },
  { id: 'WEEKEND', label: 'This weekend' },
  { id: 'NEXT_30_DAYS', label: 'Next 30 days' },
  { id: 'FREE', label: 'Free' },
] as const;

export function EventsPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const urlQuery = searchParams.get('q') || '';
  const urlFlashOnly = searchParams.get('flashSaleOnly') === 'true';
  const urlStreamOnly = searchParams.get('hasLiveStream') === 'true';

  const [page, setPage] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState<string>('All categories');
  const [timeFilter, setTimeFilter] = useState<string>('ALL');
  const [priceFilter, setPriceFilter] = useState<string>('ANY');
  const [hasLiveStream, setHasLiveStream] = useState<boolean>(urlStreamOnly);
  const [flashSaleOnly, setFlashSaleOnly] = useState<boolean>(urlFlashOnly);
  const [sortBy, setSortBy] = useState<'DATE_ASC' | 'PRICE_ASC'>('DATE_ASC');

  const pageSize = 9;

  const {
    data: eventsPage,
    isLoading,
    isFetching,
    error,
  } = useQuery({
    queryKey: [
      'events',
      {
        q: urlQuery,
        category: selectedCategory,
        timeFilter,
        priceFilter,
        hasLiveStream,
        flashSaleOnly,
        page,
        size: pageSize,
      },
    ],
    queryFn: () =>
      eventService.getEvents({
        q: urlQuery || undefined,
        category: selectedCategory,
        timeFilter,
        priceFilter,
        hasLiveStream,
        flashSaleOnly,
        page,
        size: pageSize,
      }),
  });

  const events = useMemo(() => {
    const list = [...(eventsPage?.content ?? [])];
    if (sortBy === 'PRICE_ASC') {
      list.sort((a, b) => {
        if (a.isFlashSale !== b.isFlashSale) return a.isFlashSale ? -1 : 1;
        return (a.minPrice ?? 0) - (b.minPrice ?? 0);
      });
    }
    return list;
  }, [eventsPage, sortBy]);

  const flashSaleEvents = useMemo(() => events.filter((e) => e.isFlashSale), [events]);

  const totalPages = Math.max(1, eventsPage?.totalPages ?? 1);
  const totalElements = eventsPage?.totalElements ?? 0;

  const handleQuickPill = (pillId: string) => {
    setPage(0);
    if (pillId === 'FLASH_SALE') {
      setFlashSaleOnly((prev) => !prev);
      setTimeFilter('ALL');
    } else if (pillId === 'FREE') {
      setPriceFilter((prev) => (prev === 'FREE' ? 'ANY' : 'FREE'));
    } else {
      setFlashSaleOnly(false);
      setTimeFilter(pillId);
    }
  };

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
      {/* Madfun-Inspired Editorial Hero Header */}
      <section className="border-b border-[#E2E8F0] bg-white px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-xs font-bold tracking-wider text-[#1041F0] uppercase">
                NAIROBI • MOMBASA • ONLINE
              </span>
              <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#0B1536] sm:text-5xl">
                Events happening{' '}
                <span className="bg-gradient-to-r from-[#1041F0] to-[#3B82F6] bg-clip-text text-transparent">
                  near you.
                </span>
              </h1>
              {urlQuery ? (
                <p className="mt-2 text-xs text-[#475569]">
                  Showing results for <strong className="text-[#0F172A]">&ldquo;{urlQuery}&rdquo;</strong>{' '}
                  <button
                    type="button"
                    onClick={() => setSearchParams({})}
                    className="ml-2 font-semibold text-[#1041F0] hover:underline"
                  >
                    Clear search
                  </button>
                </p>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <label className="text-xs font-semibold text-[#475569]">Sort:</label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'DATE_ASC' | 'PRICE_ASC')}
                className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#1041F0]"
              >
                <option value="DATE_ASC">Date - Soonest</option>
                <option value="PRICE_ASC">Price - Lowest</option>
              </select>
            </div>
          </div>

          {/* Quick Filter Pills */}
          <div className="flex flex-wrap gap-2">
            {QUICK_TIME_PILLS.map((pill) => {
              const isActive =
                (pill.id === 'FLASH_SALE' && flashSaleOnly) ||
                (pill.id === 'FREE' && priceFilter === 'FREE') ||
                (pill.id !== 'FLASH_SALE' && pill.id !== 'FREE' && timeFilter === pill.id && !flashSaleOnly);

              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => handleQuickPill(pill.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition-all ${
                    pill.id === 'FLASH_SALE' && isActive
                      ? 'border-amber-500 bg-amber-400 text-amber-950 shadow-xs'
                      : isActive
                        ? 'border-[#0B1536] bg-[#0B1536] text-white shadow-xs'
                        : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-slate-300 hover:text-[#0F172A]'
                  }`}
                >
                  {pill.id === 'FLASH_SALE' ? <Flame className="h-3.5 w-3.5" strokeWidth={2} /> : null}
                  {pill.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {/* Priority Flash Sale Spotlight Strip */}
        {flashSaleEvents.length > 0 ? (
          <section className="rounded-3xl bg-gradient-to-r from-[#0B1536] via-[#111E4A] to-[#1041F0] p-6 text-white shadow-lg">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 font-mono text-[11px] font-bold text-amber-950">
                  <Flame className="h-3.5 w-3.5" strokeWidth={2} />
                  PRIORITY FLASH SALE
                </span>
                <span className="hidden text-xs text-blue-200 sm:inline">Limited-time featured drops</span>
              </div>
              <Sparkles className="h-5 w-5 text-amber-300" strokeWidth={1.75} />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {flashSaleEvents.slice(0, 3).map((ev) => (
                <Link
                  key={`flash-${ev.id}`}
                  to={`/events/${ev.id}`}
                  onMouseEnter={() => handlePrefetchEvent(ev)}
                  className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-3 backdrop-blur-md transition-all hover:-translate-y-0.5 hover:bg-white/15"
                >
                  <img
                    src={resolveEventBannerUrl(ev.posterUrl || ev.bannerUrl, ev.category)}
                    alt={ev.title}
                    className="h-20 w-16 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <span className="font-mono text-[10px] font-bold text-amber-300 uppercase">
                      {ev.flashSaleLabel || 'FLASH SALE'}
                    </span>
                    <p className="truncate text-sm font-bold text-white">{ev.title}</p>
                    <p className="mt-0.5 truncate text-xs text-blue-200">
                      {ev.availableSeats ?? 0} seats left •{' '}
                      {ev.minPrice !== undefined ? formatCurrency(ev.minPrice) : 'Open'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {error ? (
          <AlertBanner
            variant="error"
            title="Unable to Load Events"
            message={error instanceof ApiError ? error.message : 'Failed to load events.'}
          />
        ) : null}

        {/* Left Filter Sidebar + 3-Column Poster Card Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <aside className="space-y-6 lg:col-span-3">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <h3 className="font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">CATEGORY</h3>
              <div className="mt-3 space-y-1.5">
                {SIDEBAR_CATEGORIES.map((cat) => (
                  <label
                    key={cat}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs font-medium text-[#0F172A] hover:bg-[#F6F8FC]"
                  >
                    <input
                      type="radio"
                      name="category"
                      checked={selectedCategory === cat}
                      onChange={() => {
                        setPage(0);
                        setSelectedCategory(cat);
                      }}
                      className="accent-[#1041F0]"
                    />
                    <span>{cat}</span>
                  </label>
                ))}
              </div>

              <div className="my-5 border-t border-[#E2E8F0]" />

              <h3 className="font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">PRICE</h3>
              <div className="mt-3 space-y-1.5">
                {PRICE_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs font-medium text-[#0F172A] hover:bg-[#F6F8FC]"
                  >
                    <input
                      type="radio"
                      name="price"
                      checked={priceFilter === opt.value}
                      onChange={() => {
                        setPage(0);
                        setPriceFilter(opt.value);
                      }}
                      className="accent-[#1041F0]"
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>

              <div className="my-5 border-t border-[#E2E8F0]" />

              <h3 className="font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">STREAMING</h3>
              <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs font-medium text-[#0F172A] hover:bg-[#F6F8FC]">
                <input
                  type="checkbox"
                  checked={hasLiveStream}
                  onChange={(e) => {
                    setPage(0);
                    setHasLiveStream(e.target.checked);
                  }}
                  className="accent-[#1041F0]"
                />
                <span className="inline-flex items-center gap-1.5">
                  <Video className="h-3.5 w-3.5 text-[#1041F0]" strokeWidth={1.75} />
                  Has live stream
                </span>
              </label>
            </div>
          </aside>

          <div className="space-y-6 lg:col-span-9">
            <div className="flex items-center justify-between text-xs text-[#475569]">
              <span className="font-mono">
                {totalElements} event{totalElements === 1 ? '' : 's'} found
              </span>
              {isFetching && !isLoading ? <span className="font-mono text-[#1041F0]">Updating...</span> : null}
            </div>

            {isLoading ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div key={idx} className="space-y-3">
                    <div className="aspect-[4/5] animate-pulse rounded-2xl bg-slate-200" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
                    <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
                  </div>
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center shadow-xs">
                <p className="text-base font-bold text-[#0F172A]">No matching events found</p>
                <p className="mt-1 text-sm text-[#475569]">
                  Try adjusting your sidebar filters or publish a new event in Organizer Studio.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {events.map((ev) => {
                  const posterSrc = resolveEventBannerUrl(ev.posterUrl || ev.bannerUrl, ev.category);
                  const isOnline = ev.locationType === 'ONLINE';
                  const locationText = isOnline
                    ? 'Online Event'
                    : `${ev.venueName || ev.venue?.name || 'Venue'}${ev.venueCity || ev.venue?.city ? `, ${ev.venueCity || ev.venue?.city}` : ''}`;

                  return (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      onMouseEnter={() => handlePrefetchEvent(ev)}
                      className="group block"
                    >
                      <Tilt3DCard maxTilt={6} className="overflow-hidden rounded-2xl bg-[#0B1536] shadow-sm">
                        <div className="relative aspect-[4/5] overflow-hidden">
                          <img
                            src={posterSrc}
                            alt={ev.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />

                          {/* Top Badges */}
                          <div
                            style={{ transform: 'translateZ(20px)' }}
                            className="absolute top-3 right-3 left-3 flex flex-wrap items-center justify-between gap-1.5"
                          >
                            {ev.isFlashSale ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-950 shadow-sm">
                                <Flame className="h-3 w-3" strokeWidth={2} />
                                FLASH SALE
                              </span>
                            ) : (
                              <span className="rounded-full bg-white/90 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0B1536]">
                                {ev.category || 'EVENT'}
                              </span>
                            )}

                            {ev.hasLiveStream ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#1041F0] px-2.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-sm">
                                <Radio className="h-3 w-3 animate-pulse" strokeWidth={2} />
                                {isOnline ? 'ONLINE' : 'LIVE STREAM'}
                              </span>
                            ) : null}
                          </div>

                          {/* Bottom Price & Remaining Seats */}
                          <div
                            style={{ transform: 'translateZ(20px)' }}
                            className="absolute right-3 bottom-3 left-3 flex items-center justify-between gap-2"
                          >
                            {ev.minPrice !== undefined ? (
                              <span className="rounded-lg bg-white/95 px-2.5 py-1 font-mono text-xs font-bold text-[#0B1536]">
                                {ev.minPrice === 0 ? 'FREE' : `From ${formatCurrency(ev.minPrice)}`}
                              </span>
                            ) : (
                              <span />
                            )}

                            {(ev.totalSeats ?? 0) > 0 ? (
                              <span className="rounded-lg bg-[#0B1536]/85 px-2.5 py-1 font-mono text-[11px] font-bold text-emerald-300 backdrop-blur-xs">
                                {ev.availableSeats ?? 0} left
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </Tilt3DCard>

                      {/* Below-Poster Editorial Metadata */}
                      <div className="mt-3 space-y-1 px-0.5">
                        <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wide text-[#1041F0] uppercase">
                          <Calendar className="h-3 w-3" strokeWidth={1.75} />
                          {formatEventDate(ev.startTime || ev.eventDate)}
                        </p>
                        <h2 className="line-clamp-1 text-base font-bold text-[#0F172A] transition-colors group-hover:text-[#1041F0]">
                          {ev.title}
                        </h2>
                        <p className="flex items-center gap-1.5 truncate text-xs text-[#475569]">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" strokeWidth={1.75} />
                          {locationText}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white px-5 py-3 text-xs text-[#475569] shadow-xs">
              <span className="font-mono">
                Page {page + 1} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 0 || isLoading}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold text-[#0F172A] hover:bg-[#F6F8FC] disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages || isLoading}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-semibold text-[#0F172A] hover:bg-[#F6F8FC] disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
