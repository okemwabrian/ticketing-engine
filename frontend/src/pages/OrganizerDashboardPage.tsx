import { useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CalendarPlus,
  CheckCircle2,
  Grid3X3,
  Loader2,
  Plus,
  Rocket,
  Search,
  Users,
  X,
} from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { ApiError } from '../lib/axios';
import { formatCurrency, formatEventDate, formatTimeRange } from '../lib/formatters';
import { bookingService } from '../services/bookingService';
import { eventService } from '../services/eventService';
import { seatService } from '../services/seatService';
import { venueService } from '../services/venueService';
import type { EventVisibility, LocationType, SeatType } from '../types/api';

type StudioTab = 'events' | 'create' | 'seats' | 'customers';

const EVENT_CATEGORIES = [
  'Conference & Training',
  'Music',
  'Business & Networking',
  'Festival',
  'Sports & Fitness',
  'Theatre & Comedy',
];

const THEME_SWATCHES = ['#1041F0', '#0B1536', '#059669', '#7C3AED'];

export function OrganizerDashboardPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as StudioTab) || 'events';
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Quick New Venue Modal
  const [venueModalOpen, setVenueModalOpen] = useState(false);
  const [venueName, setVenueName] = useState('');
  const [venueCity, setVenueCity] = useState('');
  const [venueCountry, setVenueCountry] = useState('Kenya');
  const [venueAddress, setVenueAddress] = useState('');
  const [venueCapacity, setVenueCapacity] = useState(500);
  const [isCreatingVenue, setIsCreatingVenue] = useState(false);

  // Rich Event Builder
  const [eventVenueId, setEventVenueId] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventStartTime, setEventStartTime] = useState('');
  const [eventEndTime, setEventEndTime] = useState('');
  const [locationType, setLocationType] = useState<LocationType>('VENUE');
  const [eventCategory, setEventCategory] = useState('Conference & Training');
  const [eventType, setEventType] = useState<EventVisibility>('PUBLIC');
  const [themeColor, setThemeColor] = useState('#1041F0');
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [publishingEventId, setPublishingEventId] = useState<string | null>(null);

  // Seat Generator
  const [seatEventId, setSeatEventId] = useState('');
  const [seatType, setSeatType] = useState<SeatType>('VIP');
  const [rowPrefix, setRowPrefix] = useState('A');
  const [rowCount, setRowCount] = useState(1);
  const [seatsPerRow, setSeatsPerRow] = useState(10);
  const [seatPrice, setSeatPrice] = useState(2500);
  const [isGeneratingSeats, setIsGeneratingSeats] = useState(false);
  const [seatProgress, setSeatProgress] = useState<{ done: number; total: number } | null>(null);

  // Customer search
  const [customerSearch, setCustomerSearch] = useState('');

  const { data: venues = [], isLoading: isLoadingVenues } = useQuery({
    queryKey: ['venues'],
    queryFn: () => venueService.getVenues(),
  });

  const { data: events = [], isLoading: isLoadingEvents } = useQuery({
    queryKey: ['organizerEvents'],
    queryFn: () => eventService.getOrganizerEvents(),
  });

  const { data: customersSummary, isLoading: isLoadingCustomers } = useQuery({
    queryKey: ['organizerCustomers'],
    queryFn: () => bookingService.getOrganizerCustomers(),
    enabled: activeTab === 'customers',
  });

  const resolvedVenueId = eventVenueId || (venues[0] ? String(venues[0].id) : '');
  const resolvedSeatEventId = seatEventId || (events[0] ? String(events[0].id) : '');

  const switchTab = (tab: StudioTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleCreateVenue = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsCreatingVenue(true);
    try {
      const created = await venueService.createVenue({
        name: venueName.trim(),
        city: venueCity.trim(),
        country: venueCountry.trim(),
        address: venueAddress.trim(),
        capacity: Number(venueCapacity),
      });
      setSuccess(`Venue "${created.name}" created (ID #${created.id}).`);
      setEventVenueId(String(created.id));
      setVenueName('');
      setVenueCity('');
      setVenueAddress('');
      setVenueModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['venues'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create venue.');
    } finally {
      setIsCreatingVenue(false);
    }
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsCreatingEvent(true);
    try {
      const startIso = new Date(eventStartTime).toISOString();
      const endIso = new Date(eventEndTime).toISOString();
      const created = await eventService.createEvent({
        venueId: Number(resolvedVenueId),
        title: eventTitle.trim(),
        description: eventDescription.trim(),
        startTime: startIso,
        endTime: endIso,
        locationType,
        category: eventCategory,
        eventType,
        themeColor,
      });
      setSuccess(`Event "${created.title}" created as ${created.status} (ID #${created.id}).`);
      setEventTitle('');
      setEventDescription('');
      setSeatEventId(String(created.id));
      await queryClient.invalidateQueries({ queryKey: ['organizerEvents'] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      switchTab('events');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create event.');
    } finally {
      setIsCreatingEvent(false);
    }
  };

  const handlePublishEvent = async (eventId: number | string) => {
    setError(null);
    setSuccess(null);
    setPublishingEventId(String(eventId));
    try {
      const updated = await eventService.publishEvent(eventId);
      setSuccess(`Event #${updated.id} "${updated.title}" is now PUBLISHED.`);
      await queryClient.invalidateQueries({ queryKey: ['organizerEvents'] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to publish event.');
    } finally {
      setPublishingEventId(null);
    }
  };

  const handleGenerateSeats = async (e: FormEvent) => {
    e.preventDefault();
    if (!resolvedSeatEventId) return;
    setError(null);
    setSuccess(null);
    setIsGeneratingSeats(true);

    const startCharCode = rowPrefix.trim().toUpperCase().charCodeAt(0) || 65;
    const totalRows = Math.max(1, Math.min(26, Number(rowCount)));
    setSeatProgress({ done: 0, total: totalRows });

    let totalCreated = 0;
    try {
      for (let i = 0; i < totalRows; i += 1) {
        const label = String.fromCharCode(startCharCode + i);
        const createdBatch = await seatService.createSeats(resolvedSeatEventId, {
          rowLabel: label,
          startSeatNumber: 1,
          endSeatNumber: Number(seatsPerRow),
          seatType,
          price: Number(seatPrice),
        });
        totalCreated += createdBatch.length;
        setSeatProgress({ done: i + 1, total: totalRows });
      }
      setSuccess(
        `Generated ${totalCreated} ${seatType} seats across ${totalRows} row(s) at ${formatCurrency(seatPrice)} each.`,
      );
      await queryClient.invalidateQueries({ queryKey: ['seats', resolvedSeatEventId] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Seat generation failed.');
    } finally {
      setIsGeneratingSeats(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    const rows = customersSummary?.customers ?? [];
    const q = customerSearch.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (c) => c.email.toLowerCase().includes(q) || (c.fullName || '').toLowerCase().includes(q),
    );
  }, [customersSummary, customerSearch]);

  const tabClass = (tab: StudioTab) =>
    `inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
      activeTab === tab
        ? 'border-[#1041F0] bg-[#1041F0] text-white shadow-xs'
        : 'border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A]'
    }`;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-semibold text-[#1041F0]">ORGANIZER STUDIO</span>
          <h1 className="mt-0.5 text-2xl font-bold text-[#0F172A] sm:text-3xl">
            Events, Seat Maps &amp; Customer Analytics
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => switchTab('events')} className={tabClass('events')}>
            <Rocket className="h-4 w-4" strokeWidth={1.75} />
            Events ({events.length})
          </button>
          <button type="button" onClick={() => switchTab('create')} className={tabClass('create')}>
            <CalendarPlus className="h-4 w-4" strokeWidth={1.75} />
            Create Event
          </button>
          <button type="button" onClick={() => switchTab('seats')} className={tabClass('seats')}>
            <Grid3X3 className="h-4 w-4" strokeWidth={1.75} />
            Seat Map Generator
          </button>
          <button type="button" onClick={() => switchTab('customers')} className={tabClass('customers')}>
            <Users className="h-4 w-4" strokeWidth={1.75} />
            Customers
          </button>
        </div>
      </div>

      {error ? (
        <AlertBanner variant="error" title="Operation Failed" message={error} onDismiss={() => setError(null)} />
      ) : null}
      {success ? (
        <AlertBanner variant="success" title="Success" message={success} onDismiss={() => setSuccess(null)} />
      ) : null}

      {/* Empty-State Welcome Banner */}
      {!isLoadingEvents && events.length === 0 && activeTab === 'events' ? (
        <div className="rounded-3xl bg-[#0B1536] p-8 text-white shadow-md">
          <h2 className="text-2xl font-bold">Welcome, thanks for signing up!</h2>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            Start by creating your first event, configuring your seat inventory, and publishing live tickets in minutes.
          </p>
          <button
            type="button"
            onClick={() => switchTab('create')}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1041F0] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B32C4]"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} />
            Create new event
          </button>
        </div>
      ) : null}

      {/* Tab 1: Events & Publishing */}
      {activeTab === 'events' && events.length > 0 ? (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F172A]">Your Events</h2>
            <button
              type="button"
              onClick={() => switchTab('create')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1041F0] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B32C4]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              New Event
            </button>
          </div>

          <div className="space-y-3">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-[#94A3B8]">#{ev.id}</span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                        ev.status === 'PUBLISHED'
                          ? 'bg-emerald-50 text-[#10B981]'
                          : 'bg-amber-50 text-[#F59E0B]'
                      }`}
                    >
                      {ev.status}
                    </span>
                    {ev.category ? (
                      <span className="rounded bg-white px-2 py-0.5 text-[11px] font-medium text-[#475569]">
                        {ev.category}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 font-bold text-[#0F172A]">{ev.title}</p>
                  <p className="text-xs text-[#475569]">
                    {formatTimeRange(ev.startTime || ev.eventDate, ev.endTime || ev.endDate)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {ev.status !== 'PUBLISHED' ? (
                    <button
                      type="button"
                      disabled={publishingEventId === String(ev.id)}
                      onClick={() => void handlePublishEvent(ev.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                    >
                      {publishingEventId === String(ev.id) ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                      ) : (
                        <Rocket className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                      Publish
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#10B981]">
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                      Live
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setSeatEventId(String(ev.id));
                      switchTab('seats');
                    }}
                    className="rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50"
                  >
                    Configure Seats
                  </button>

                  <Link
                    to={`/events/${ev.id}`}
                    className="rounded-xl border border-[#1041F0]/30 bg-blue-50 px-3 py-2 text-xs font-semibold text-[#1041F0] hover:bg-blue-100"
                  >
                    Preview Page
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Tab 2: Rich Event Builder */}
      {activeTab === 'create' ? (
        <form
          onSubmit={handleCreateEvent}
          className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8"
        >
          <div className="border-b border-[#E2E8F0] pb-4">
            <h2 className="text-lg font-bold text-[#0F172A]">Create New Event</h2>
            <p className="mt-1 text-xs text-[#475569]">
              Configure schedule, location mode, category, and brand accent color.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Event Title</label>
              <input
                type="text"
                required
                value={eventTitle}
                onChange={(e) => setEventTitle(e.target.value)}
                placeholder="Nairobi Tech & Afrobeats Festival 2027"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Description</label>
              <textarea
                rows={3}
                value={eventDescription}
                onChange={(e) => setEventDescription(e.target.value)}
                placeholder="Live engineering summit and concert"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Start Date &amp; Time</label>
                <input
                  type="datetime-local"
                  required
                  value={eventStartTime}
                  onChange={(e) => setEventStartTime(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 text-xs text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">End Date &amp; Time</label>
                <input
                  type="datetime-local"
                  required
                  value={eventEndTime}
                  onChange={(e) => setEventEndTime(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 text-xs text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Location Mode</span>
              <div className="grid grid-cols-3 gap-2">
                {(['VENUE', 'ONLINE', 'HYBRID'] as LocationType[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setLocationType(mode)}
                    className={`rounded-xl border py-2 font-mono text-xs font-semibold transition-colors ${
                      locationType === mode
                        ? 'border-[#1041F0] bg-[#1041F0]/10 text-[#1041F0]'
                        : 'border-[#E2E8F0] bg-[#F6F8FC] text-[#475569]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-[#0F172A]">Venue</label>
                <button
                  type="button"
                  onClick={() => setVenueModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1041F0] hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                  New Venue
                </button>
              </div>
              <select
                required
                disabled={isLoadingVenues}
                value={resolvedVenueId}
                onChange={(e) => setEventVenueId(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
              >
                <option value="" disabled>
                  {venues.length === 0 ? 'Create a venue first (+ New Venue)' : 'Select a venue...'}
                </option>
                {venues.map((v) => (
                  <option key={v.id} value={String(v.id)}>
                    {v.name} ({v.city})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Category</span>
              <div className="flex flex-wrap gap-2">
                {EVENT_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setEventCategory(cat)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                      eventCategory === cat
                        ? 'border-[#1041F0] bg-[#1041F0] text-white'
                        : 'border-[#E2E8F0] bg-[#F6F8FC] text-[#475569]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Visibility</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['PUBLIC', 'PRIVATE'] as EventVisibility[]).map((vis) => (
                    <button
                      key={vis}
                      type="button"
                      onClick={() => setEventType(vis)}
                      className={`rounded-xl border py-2 font-mono text-xs font-semibold ${
                        eventType === vis
                          ? 'border-[#1041F0] bg-[#1041F0]/10 text-[#1041F0]'
                          : 'border-[#E2E8F0] bg-[#F6F8FC] text-[#475569]'
                      }`}
                    >
                      {vis}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Theme Color</span>
                <div className="flex items-center gap-3 pt-1">
                  {THEME_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setThemeColor(hex)}
                      aria-label={`Select color ${hex}`}
                      style={{ backgroundColor: hex }}
                      className={`h-8 w-8 rounded-full transition-transform ${
                        themeColor === hex ? 'scale-110 ring-2 ring-[#1041F0] ring-offset-2' : 'opacity-80'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isCreatingEvent || !resolvedVenueId}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0B32C4] disabled:opacity-50"
          >
            {isCreatingEvent ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} /> : null}
            Create Event
          </button>
        </form>
      ) : null}

      {/* Tab 3: Seat Map Generator */}
      {activeTab === 'seats' ? (
        <div className="mx-auto max-w-2xl rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8">
          <h2 className="text-lg font-bold text-[#0F172A]">Seat Map Generator</h2>
          <p className="mt-1 text-xs text-[#475569]">
            Batch-create rows of numbered seats for any event via <span className="font-mono">POST /events/:id/seats</span>.
          </p>

          <form onSubmit={handleGenerateSeats} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Target Event</label>
              <select
                required
                value={resolvedSeatEventId}
                onChange={(e) => setSeatEventId(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
              >
                <option value="" disabled>
                  Select an event...
                </option>
                {events.map((ev) => (
                  <option key={ev.id} value={String(ev.id)}>
                    #{ev.id} — {ev.title} ({ev.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Section / Tier</label>
                <select
                  value={seatType}
                  onChange={(e) => setSeatType(e.target.value as SeatType)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 font-mono text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                >
                  <option value="VIP">VIP</option>
                  <option value="STANDARD">STANDARD</option>
                  <option value="EARLY_BIRD">EARLY_BIRD</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Price (KES)</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  value={seatPrice}
                  onChange={(e) => setSeatPrice(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 font-mono text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Starting Row</label>
                <input
                  type="text"
                  maxLength={1}
                  required
                  value={rowPrefix}
                  onChange={(e) => setRowPrefix(e.target.value.toUpperCase())}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 font-mono text-sm text-[#0F172A] uppercase outline-none focus:border-[#1041F0] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Rows</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  required
                  value={rowCount}
                  onChange={(e) => setRowCount(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 font-mono text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Seats / Row</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  required
                  value={seatsPerRow}
                  onChange={(e) => setSeatsPerRow(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 font-mono text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                />
              </div>
            </div>

            {seatProgress ? (
              <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-3">
                <div className="flex justify-between font-mono text-xs text-[#475569]">
                  <span>Generating rows...</span>
                  <span>
                    {seatProgress.done}/{seatProgress.total}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-[#1041F0] transition-all"
                    style={{ width: `${(seatProgress.done / seatProgress.total) * 100}%` }}
                  />
                </div>
              </div>
            ) : null}

            <button
              type="submit"
              disabled={isGeneratingSeats || events.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0B32C4] disabled:opacity-50"
            >
              {isGeneratingSeats ? (
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
              ) : (
                <Grid3X3 className="h-4 w-4" strokeWidth={1.75} />
              )}
              {isGeneratingSeats ? 'Generating Seats...' : `Generate ${rowCount * seatsPerRow} Seats`}
            </button>
          </form>
        </div>
      ) : null}

      {/* Tab 4: All Customers & Revenue Analytics */}
      {activeTab === 'customers' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">CUSTOMERS</p>
              <p className="mt-2 font-mono text-2xl font-bold text-[#0F172A]">
                {customersSummary?.totalCustomers ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                TOTAL TICKETS SOLD
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-[#1041F0]">
                {customersSummary?.totalTickets ?? 0}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                TOTAL REVENUE
              </p>
              <p className="mt-2 font-mono text-2xl font-bold text-[#10B981]">
                {formatCurrency(customersSummary?.totalRevenue ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
              <p className="font-mono text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                PER CUSTOMER AVG
              </p>
              <p className="mt-2 font-mono text-sm font-bold text-[#0F172A]">
                {customersSummary?.perCustomerTickets ?? 0} tickets •{' '}
                {formatCurrency(customersSummary?.perCustomerRevenue ?? 0)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#0F172A]">All Customers</h2>
              <div className="relative w-full sm:w-72">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                  strokeWidth={1.75}
                />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Filter by name or email..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] py-2 pr-3 pl-9 text-xs text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                />
              </div>
            </div>

            {isLoadingCustomers ? (
              <div className="flex justify-center py-10">
                <Loader2 className="h-5 w-5 animate-spin text-[#1041F0]" strokeWidth={1.75} />
              </div>
            ) : filteredCustomers.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#475569]">
                No confirmed ticket buyers yet. Once attendees confirm bookings, their analytics appear here.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E2E8F0] bg-[#F6F8FC] text-[#475569]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Customer</th>
                      <th className="px-4 py-3 font-semibold">Email</th>
                      <th className="px-4 py-3 text-right font-semibold">Tickets</th>
                      <th className="px-4 py-3 text-right font-semibold">Events</th>
                      <th className="px-4 py-3 text-right font-semibold">Total Spent</th>
                      <th className="px-4 py-3 font-semibold">First Purchase</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {filteredCustomers.map((c) => (
                      <tr key={c.email} className="hover:bg-[#F6F8FC]/60">
                        <td className="px-4 py-3 font-semibold text-[#0F172A]">{c.fullName}</td>
                        <td className="px-4 py-3 font-mono text-[#475569]">{c.email}</td>
                        <td className="px-4 py-3 text-right font-mono font-semibold text-[#0F172A]">{c.tickets}</td>
                        <td className="px-4 py-3 text-right font-mono text-[#475569]">{c.events}</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-[#1041F0]">
                          {formatCurrency(c.totalSpent)}
                        </td>
                        <td className="px-4 py-3 text-[#475569]">{formatEventDate(c.firstBoughtAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Inline Quick New Venue Modal */}
      {venueModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1536]/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                <Building2 className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                Create New Venue
              </h3>
              <button
                type="button"
                onClick={() => setVenueModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={handleCreateVenue} className="space-y-3">
              <input
                type="text"
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="Venue Name (e.g. Kasarani Indoor Arena)"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-sm outline-none focus:border-[#1041F0]"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={venueCity}
                  onChange={(e) => setVenueCity(e.target.value)}
                  placeholder="City (e.g. Nairobi)"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-sm outline-none focus:border-[#1041F0]"
                />
                <input
                  type="text"
                  required
                  value={venueCountry}
                  onChange={(e) => setVenueCountry(e.target.value)}
                  placeholder="Country"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-sm outline-none focus:border-[#1041F0]"
                />
              </div>
              <input
                type="text"
                required
                value={venueAddress}
                onChange={(e) => setVenueAddress(e.target.value)}
                placeholder="Street Address"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-sm outline-none focus:border-[#1041F0]"
              />
              <input
                type="number"
                min={1}
                required
                value={venueCapacity}
                onChange={(e) => setVenueCapacity(Number(e.target.value))}
                placeholder="Capacity"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 font-mono text-sm outline-none focus:border-[#1041F0]"
              />
              <button
                type="submit"
                disabled={isCreatingVenue}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] py-2.5 text-sm font-semibold text-white hover:bg-[#0B32C4] disabled:opacity-50"
              >
                {isCreatingVenue ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} /> : null}
                Save Venue
              </button>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
