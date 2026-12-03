import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  CalendarPlus,
  CheckCircle2,
  Copy,
  Edit3,
  Flame,
  Grid3X3,
  Loader2,
  MapPin,
  Megaphone,
  Plus,
  Rocket,
  Search,
  ShieldCheck,
  Smartphone,
  Tag,
  Upload,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/axios';
import { formatCurrency, formatEventDate, formatTimeRange } from '../lib/formatters';
import { PEXELS_PRESETS, resolveEventBannerUrl } from '../lib/pexelsPresets';
import { bookingService } from '../services/bookingService';
import { eventService } from '../services/eventService';
import { organizerService } from '../services/organizerService';
import { seatService } from '../services/seatService';
import { venueService } from '../services/venueService';
import type { EventItem, EventVisibility, LocationType, SeatType, StreamPlatform } from '../types/api';

type StudioTab = 'events' | 'create' | 'seats' | 'customers';

const EVENT_CATEGORIES = [
  'Music',
  'Comedy',
  'Festival',
  'Sports',
  'Arts & theatre',
  'Nightlife',
  'Food & drink',
  'Wellness',
  'Conference',
];

const THEME_SWATCHES = [
  { hex: '#0A0A0A', label: 'Obsidian Black & White' },
  { hex: '#FFFFFF', label: 'Pure White Editorial' },
  { hex: '#1041F0', label: 'Cobalt Royal' },
  { hex: '#0F5132', label: 'Emerald Forest' },
  { hex: '#7F1D1D', label: 'Crimson Noir' },
  { hex: '#1E1B4B', label: 'Royal Gold' },
];

export function OrganizerDashboardPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as StudioTab) || 'events';
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);

  // Quick New Venue Modal
  const [venueModalOpen, setVenueModalOpen] = useState(false);
  const [venueName, setVenueName] = useState('');
  const [venueCity, setVenueCity] = useState('');
  const [venueCountry, setVenueCountry] = useState('Kenya');
  const [venueAddress, setVenueAddress] = useState('');
  const [venueCapacity, setVenueCapacity] = useState(500);
  const [isCreatingVenue, setIsCreatingVenue] = useState(false);

  // Edit Event Modal
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editVenueId, setEditVenueId] = useState('');
  const [editLocationType, setEditLocationType] = useState<LocationType>('IN_PERSON');
  const [editCategory, setEditCategory] = useState('Music');
  const [editPosterUrl, setEditPosterUrl] = useState('');
  const [editThemeColor, setEditThemeColor] = useState('#1041F0');
  const [editStreamPlatform, setEditStreamPlatform] = useState<StreamPlatform>('ZOOM');
  const [editStreamUrl, setEditStreamUrl] = useState('');
  const [isUpdatingEvent, setIsUpdatingEvent] = useState(false);

  // Rich Event Builder
  const [eventVenueId, setEventVenueId] = useState('');
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [eventStartTime, setEventStartTime] = useState('');
  const [eventEndTime, setEventEndTime] = useState('');
  const [locationType, setLocationType] = useState<LocationType>('IN_PERSON');
  const [eventCategory, setEventCategory] = useState('Music');
  const [eventType, setEventType] = useState<EventVisibility>('PUBLIC');
  const [posterUrl, setPosterUrl] = useState('');
  const [themeColor, setThemeColor] = useState('#1041F0');
  const [isFlashSale, setIsFlashSale] = useState(false);
  const [flashSaleLabel, setFlashSaleLabel] = useState('FLASH SALE • 30% OFF');
  const [streamPlatform, setStreamPlatform] = useState<StreamPlatform>('ZOOM');
  const [streamUrl, setStreamUrl] = useState('');
  const [isCreatingEvent, setIsCreatingEvent] = useState(false);
  const [publishingEventId, setPublishingEventId] = useState<string | null>(null);
  const [togglingFlashId, setTogglingFlashId] = useState<string | null>(null);

  // Seat Generator + Discounts + Announcements
  const [seatEventId, setSeatEventId] = useState('');
  const [seatType, setSeatType] = useState<SeatType>('VIP');
  const [rowPrefix, setRowPrefix] = useState('A');
  const [rowCount, setRowCount] = useState(1);
  const [seatsPerRow, setSeatsPerRow] = useState(10);
  const [seatPrice, setSeatPrice] = useState(2500);
  const [isGeneratingSeats, setIsGeneratingSeats] = useState(false);
  const [seatProgress, setSeatProgress] = useState<{ done: number; total: number } | null>(null);

  // Discounts Form
  const [discountCode, setDiscountCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(20);
  const [discountMaxUses, setDiscountMaxUses] = useState(100);
  const [isCreatingDiscount, setIsCreatingDiscount] = useState(false);

  // Announcements Form
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annTarget, setAnnTarget] = useState('ALL');
  const [isCreatingAnn, setIsCreatingAnn] = useState(false);

  const [customerSearch, setCustomerSearch] = useState('');

  const { data: venues = [], isLoading: isLoadingVenues } = useQuery({
    queryKey: ['venues'],
    queryFn: () => venueService.getVenues(),
  });

  const { data: events = [], isLoading: isLoadingEvents } = useQuery({
    queryKey: ['organizerEvents'],
    queryFn: () => eventService.getOrganizerEvents(),
  });

  const resolvedVenueId = eventVenueId || (venues[0] ? String(venues[0].id) : '');
  const resolvedSeatEventId = seatEventId || (events[0] ? String(events[0].id) : '');

  const { data: seatInventory = [] } = useQuery({
    queryKey: ['seats', resolvedSeatEventId],
    queryFn: () => seatService.getSeatsByEvent(resolvedSeatEventId),
    enabled: Boolean(resolvedSeatEventId) && activeTab === 'seats',
  });

  const { data: seatSummary } = useQuery({
    queryKey: ['seatSummary', resolvedSeatEventId],
    queryFn: () => seatService.getSeatSummary(resolvedSeatEventId),
    enabled: Boolean(resolvedSeatEventId) && activeTab === 'seats',
  });

  const { data: eventDiscounts = [] } = useQuery({
    queryKey: ['discounts', resolvedSeatEventId],
    queryFn: () => eventService.getDiscounts(resolvedSeatEventId),
    enabled: Boolean(resolvedSeatEventId) && activeTab === 'seats',
  });

  const { data: eventAnnouncements = [] } = useQuery({
    queryKey: ['announcements', resolvedSeatEventId],
    queryFn: () => eventService.getAnnouncements(resolvedSeatEventId),
    enabled: Boolean(resolvedSeatEventId) && activeTab === 'seats',
  });

  const { data: customersSummary, isLoading: isLoadingCustomers } = useQuery({
    queryKey: ['organizerCustomers'],
    queryFn: () => bookingService.getOrganizerCustomers(),
    enabled: activeTab === 'customers',
  });

  const { data: organizerProfile, isLoading: isLoadingProfile } = useQuery({
    queryKey: ['myOrganizerProfile'],
    queryFn: () => organizerService.getMyProfile(),
  });

  const seatCounts = useMemo(() => {
    return seatInventory.reduce(
      (acc, s) => {
        acc.total += 1;
        if (s.status === 'AVAILABLE') acc.available += 1;
        else if (s.status === 'BOOKED') acc.booked += 1;
        return acc;
      },
      { total: 0, available: 0, booked: 0 },
    );
  }, [seatInventory]);

  const switchTab = (tab: StudioTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const handleLocalFileUpload = (e: ChangeEvent<HTMLInputElement>, setter: (val: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result);
        showToast({ variant: 'info', title: 'Poster Loaded', message: `${file.name} attached to event.` });
      }
    };
    reader.readAsDataURL(file);
  };

  const openEditModal = (ev: EventItem) => {
    setEditingEvent(ev);
    setEditTitle(ev.title);
    setEditDescription(ev.description || '');
    setEditVenueId(String(ev.venueId ?? ev.venue?.id ?? ''));
    setEditLocationType(ev.locationType || 'IN_PERSON');
    setEditCategory(ev.category || 'Music');
    setEditPosterUrl(ev.posterUrl || ev.bannerUrl || '');
    setEditThemeColor(ev.themeColor || '#1041F0');
    setEditStreamPlatform((ev.streamPlatform as StreamPlatform) || 'ZOOM');
    setEditStreamUrl(ev.streamUrl || '');
  };

  const handleUpdateEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingEvent) return;
    setIsUpdatingEvent(true);
    try {
      await eventService.updateEvent(editingEvent.id, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        venueId: editVenueId ? Number(editVenueId) : undefined,
        locationType: editLocationType,
        category: editCategory,
        posterUrl: editPosterUrl.trim(),
        bannerUrl: editPosterUrl.trim(),
        themeColor: editThemeColor,
        streamPlatform: editLocationType !== 'IN_PERSON' ? editStreamPlatform : '',
        streamUrl: editLocationType !== 'IN_PERSON' ? editStreamUrl.trim() : '',
        hasLiveStream: editLocationType !== 'IN_PERSON' || Boolean(editStreamUrl.trim()),
      });
      showToast({
        variant: 'success',
        title: 'Event Updated',
        message: `"${editTitle.trim()}" saved.`,
      });
      setEditingEvent(null);
      await queryClient.invalidateQueries({ queryKey: ['organizerEvents'] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['event', String(editingEvent.id)] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Update Failed',
        message: err instanceof ApiError ? err.message : 'Unable to update event.',
      });
    } finally {
      setIsUpdatingEvent(false);
    }
  };

  const handleToggleFlashSale = async (ev: EventItem) => {
    setTogglingFlashId(String(ev.id));
    try {
      const next = !ev.isFlashSale;
      await eventService.toggleFlashSale(ev.id, {
        isFlashSale: next,
        flashSaleLabel: ev.flashSaleLabel || 'FLASH SALE • LIMITED TIME',
      });
      showToast({
        variant: next ? 'success' : 'info',
        title: next ? 'Flash Sale Activated' : 'Flash Sale Removed',
        message: next ? `"${ev.title}" is pinned to the top of discovery.` : `"${ev.title}" returned to standard listing.`,
      });
      await queryClient.invalidateQueries({ queryKey: ['organizerEvents'] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['flashSaleBanner'] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Flash Sale Error',
        message: err instanceof ApiError ? err.message : 'Could not update Flash Sale status.',
      });
    } finally {
      setTogglingFlashId(null);
    }
  };

  const handleCreateVenue = async (e: FormEvent) => {
    e.preventDefault();
    setIsCreatingVenue(true);
    try {
      const created = await venueService.createVenue({
        name: venueName.trim(),
        city: venueCity.trim(),
        country: venueCountry.trim(),
        address: venueAddress.trim(),
        capacity: Number(venueCapacity),
      });
      showToast({ variant: 'success', title: 'Venue Created', message: `"${created.name}" is ready.` });
      setEventVenueId(String(created.id));
      setVenueName('');
      setVenueCity('');
      setVenueAddress('');
      setVenueModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ['venues'] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Venue Error',
        message: err instanceof ApiError ? err.message : 'Failed to create venue.',
      });
    } finally {
      setIsCreatingVenue(false);
    }
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    setIsCreatingEvent(true);
    try {
      const created = await eventService.createEvent({
        venueId: Number(resolvedVenueId),
        title: eventTitle.trim(),
        description: eventDescription.trim(),
        startTime: new Date(eventStartTime).toISOString(),
        endTime: new Date(eventEndTime).toISOString(),
        locationType,
        category: eventCategory,
        eventType,
        posterUrl: posterUrl.trim() || undefined,
        bannerUrl: posterUrl.trim() || undefined,
        themeColor,
        isFlashSale,
        flashSaleLabel: isFlashSale ? flashSaleLabel.trim() : undefined,
        streamPlatform: locationType !== 'IN_PERSON' ? streamPlatform : undefined,
        streamUrl: locationType !== 'IN_PERSON' ? streamUrl.trim() || undefined : undefined,
        hasLiveStream: locationType !== 'IN_PERSON' || Boolean(streamUrl.trim()),
      });
      showToast({ variant: 'success', title: 'Draft Event Created', message: `"${created.title}" created.` });
      setEventTitle('');
      setEventDescription('');
      setPosterUrl('');
      setStreamUrl('');
      setSeatEventId(String(created.id));
      await queryClient.invalidateQueries({ queryKey: ['organizerEvents'] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      switchTab('events');
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Create Event Failed',
        message: err instanceof ApiError ? err.message : 'Failed to create event.',
      });
    } finally {
      setIsCreatingEvent(false);
    }
  };

  const handlePublishEvent = async (eventId: number | string) => {
    setPublishingEventId(String(eventId));
    try {
      const updated = await eventService.publishEvent(eventId);
      showToast({
        variant: 'success',
        title: 'Event Published!',
        message: `"${updated.title}" is now live for ticket buyers.`,
      });
      await queryClient.invalidateQueries({ queryKey: ['organizerEvents'] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['flashSaleBanner'] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Publish Failed',
        message: err instanceof ApiError ? err.message : 'Failed to publish event.',
      });
    } finally {
      setPublishingEventId(null);
    }
  };

  const handleGenerateSeats = async (e: FormEvent) => {
    e.preventDefault();
    if (!resolvedSeatEventId) return;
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
      showToast({
        variant: 'success',
        title: 'Seats Generated',
        message: `Added ${totalCreated} ${seatType} seats across ${totalRows} row(s).`,
      });
      await queryClient.invalidateQueries({ queryKey: ['seats', resolvedSeatEventId] });
      await queryClient.invalidateQueries({ queryKey: ['seatSummary', resolvedSeatEventId] });
      await queryClient.invalidateQueries({ queryKey: ['organizerEvents'] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Seat Generation Failed',
        message: err instanceof ApiError ? err.message : 'Failed to create seats.',
      });
    } finally {
      setIsGeneratingSeats(false);
    }
  };

  const handleCreateDiscount = async (e: FormEvent) => {
    e.preventDefault();
    if (!resolvedSeatEventId || !discountCode.trim()) return;
    setIsCreatingDiscount(true);
    try {
      const created = await eventService.createDiscount(resolvedSeatEventId, {
        code: discountCode.trim().toUpperCase(),
        discountPercent: Number(discountPercent),
        maxUses: Number(discountMaxUses),
      });
      showToast({
        variant: 'success',
        title: `Promo ${created.code} Created`,
        message: `${created.discountPercent}% off up to ${created.maxUses} uses.`,
      });
      setDiscountCode('');
      await queryClient.invalidateQueries({ queryKey: ['discounts', resolvedSeatEventId] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Promo Error',
        message: err instanceof ApiError ? err.message : 'Could not create promo code.',
      });
    } finally {
      setIsCreatingDiscount(false);
    }
  };

  const handleCreateAnnouncement = async (e: FormEvent) => {
    e.preventDefault();
    if (!resolvedSeatEventId) return;
    setIsCreatingAnn(true);
    try {
      const created = await eventService.createAnnouncement(resolvedSeatEventId, {
        title: annTitle.trim(),
        message: annMessage.trim(),
        targetSection: annTarget.trim() || 'ALL',
      });
      showToast({
        variant: 'success',
        title: 'Announcement Broadcast',
        message: `Sent "${created.title}" to ${created.targetSection}.`,
      });
      setAnnTitle('');
      setAnnMessage('');
      await queryClient.invalidateQueries({ queryKey: ['announcements', resolvedSeatEventId] });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Broadcast Failed',
        message: err instanceof ApiError ? err.message : 'Could not publish announcement.',
      });
    } finally {
      setIsCreatingAnn(false);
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
            Events, Flash Sales, Posters &amp; Live Streams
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
            Seats, Promos &amp; Alerts
          </button>
          <button type="button" onClick={() => switchTab('customers')} className={tabClass('customers')}>
            <Users className="h-4 w-4" strokeWidth={1.75} />
            Customers
          </button>
        </div>
      </div>

      {/* Organizer Profile Header / Onboarding Banner */}
      {!isLoadingProfile && organizerProfile ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xs sm:p-5">
          <div className="flex items-center gap-4">
            {organizerProfile.logoUrl ? (
              <img
                src={organizerProfile.logoUrl}
                alt={organizerProfile.organizationName}
                className="h-14 w-14 rounded-xl border border-[#E2E8F0] object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-[#1041F0]">
                <Building2 className="h-6 w-6" strokeWidth={1.75} />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#0F172A]">{organizerProfile.organizationName}</h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                  <ShieldCheck className="h-3 w-3" strokeWidth={2} />
                  Verified Organizer
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                  {organizerProfile.sellerType}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#64748B]">
                {organizerProfile.location ? (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {organizerProfile.location}, {organizerProfile.country}
                  </span>
                ) : null}
                {organizerProfile.mpesaPayoutType && organizerProfile.mpesaPayoutNumber ? (
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#0F172A]">
                    <Smartphone className="h-3.5 w-3.5 text-emerald-600" strokeWidth={1.75} />
                    M-Pesa {organizerProfile.mpesaPayoutType}: {organizerProfile.mpesaPayoutNumber}
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          <Link
            to="/become-organizer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-100"
          >
            <Edit3 className="h-3.5 w-3.5 text-[#1041F0]" strokeWidth={1.75} />
            Edit Profile
          </Link>
        </div>
      ) : !isLoadingProfile && organizerProfile === null ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5">
          <div>
            <p className="text-sm font-bold text-[#0F172A]">Complete your Organizer Profile &amp; M-Pesa Payouts</p>
            <p className="mt-0.5 text-xs text-[#475569]">
              Add your organization logo, public bio, and M-Pesa payout details so attendees see your verified brand on events and receipts.
            </p>
          </div>
          <Link
            to="/become-organizer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1041F0] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B32C4]"
          >
            <Building2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            Complete Profile
          </Link>
        </div>
      ) : null}

      {/* Empty-State Welcome Banner */}
      {!isLoadingEvents && events.length === 0 && activeTab === 'events' ? (
        <div className="rounded-3xl bg-[#0B1536] p-8 text-white shadow-md">
          <h2 className="text-2xl font-bold">Welcome, thanks for signing up!</h2>
          <p className="mt-2 max-w-xl text-sm text-slate-300">
            Create your first event with a custom poster, theme swatch, Zoom/Meet stream, and tiered seat inventory.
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

      {/* Tab 1: Events & One-Click Flash Sale Toggle */}
      {activeTab === 'events' && events.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {events.map((ev) => (
            <div
              key={ev.id}
              className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs transition-all hover:shadow-md"
            >
              <div className="relative h-36 bg-[#0B1536]">
                <img
                  src={resolveEventBannerUrl(ev.posterUrl || ev.bannerUrl, ev.category)}
                  alt={ev.title}
                  className="h-full w-full object-cover opacity-80"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1536] via-transparent to-transparent" />
                <div className="absolute top-3 right-3 left-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-white/90 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#0B1536]">
                      #{ev.id} • {ev.locationType || 'IN_PERSON'}
                    </span>
                    {ev.isFlashSale ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-950">
                        <Flame className="h-3 w-3" strokeWidth={2} />
                        FLASH SALE
                      </span>
                    ) : null}
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                      ev.status === 'PUBLISHED' ? 'bg-[#10B981] text-white' : 'bg-amber-400 text-amber-950'
                    }`}
                  >
                    {ev.status}
                  </span>
                </div>
              </div>

              <div className="space-y-3 p-5">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">{ev.title}</h3>
                  <p className="mt-0.5 text-xs text-[#475569]">
                    {ev.venueName || `Venue #${ev.venueId}`} •{' '}
                    {formatTimeRange(ev.startTime || ev.eventDate, ev.endTime || ev.endDate)}
                  </p>
                </div>

                {(ev.totalSeats ?? 0) > 0 ? (
                  <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-3">
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className="font-semibold text-[#10B981]">{ev.availableSeats ?? 0} available</span>
                      <span className="text-[#475569]">
                        {ev.bookedSeats ?? 0} booked / {ev.totalSeats} total
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full bg-[#10B981] transition-all"
                        style={{
                          width: `${Math.round(((ev.availableSeats ?? 0) / Math.max(1, ev.totalSeats ?? 1)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ) : null}

                <div className="flex flex-wrap gap-2 pt-1">
                  {ev.status !== 'PUBLISHED' ? (
                    <button
                      type="button"
                      disabled={publishingEventId === String(ev.id)}
                      onClick={() => void handlePublishEvent(ev.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-600 disabled:opacity-50"
                    >
                      {publishingEventId === String(ev.id) ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
                      ) : (
                        <Rocket className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                      Publish
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-[#10B981]">
                      <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Live
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={togglingFlashId === String(ev.id)}
                    onClick={() => void handleToggleFlashSale(ev)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      ev.isFlashSale
                        ? 'border-amber-400 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : 'border-[#E2E8F0] bg-white text-[#475569] hover:border-amber-300 hover:text-amber-800'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {ev.isFlashSale ? 'Flash Sale ON' : 'Flash Sale Priority'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(ev)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-semibold text-[#0F172A] hover:bg-[#F6F8FC]"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-[#1041F0]" strokeWidth={1.75} />
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSeatEventId(String(ev.id));
                      switchTab('seats');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#1041F0]/30 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1041F0] hover:bg-blue-100"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Seats / Promos
                  </button>

                  <Link
                    to={`/events/${ev.id}`}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-1.5 text-xs font-semibold text-[#475569] hover:text-[#0F172A]"
                  >
                    Preview
                  </Link>
                </div>
              </div>
            </div>
          ))}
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
              Upload an event flier, choose a custom Black &amp; White or brand theme, and configure Zoom / Google Meet streams.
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

            {/* Location Mode + Stream Config */}
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-[#0F172A]">Location Mode</span>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'IN_PERSON' as LocationType, label: 'In-Person Venue' },
                  { id: 'ONLINE' as LocationType, label: 'Online Event' },
                  { id: 'HYBRID' as LocationType, label: 'Hybrid + Stream' },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setLocationType(mode.id)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition-colors ${
                      locationType === mode.id
                        ? 'border-[#1041F0] bg-[#1041F0]/10 text-[#1041F0]'
                        : 'border-[#E2E8F0] bg-[#F6F8FC] text-[#475569]'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {locationType !== 'IN_PERSON' ? (
              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#1041F0]/25 bg-blue-50/40 p-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Stream Platform</label>
                  <select
                    value={streamPlatform}
                    onChange={(e) => setStreamPlatform(e.target.value as StreamPlatform)}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#1041F0]"
                  >
                    <option value="ZOOM">Zoom</option>
                    <option value="GOOGLE_MEET">Google Meet</option>
                    <option value="YOUTUBE_LIVE">YouTube Live</option>
                    <option value="CUSTOM">Custom Link</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">
                    Meeting / Stream URL (shown only to ticket holders)
                  </label>
                  <div className="relative">
                    <Video
                      className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                      strokeWidth={1.75}
                    />
                    <input
                      type="url"
                      value={streamUrl}
                      onChange={(e) => setStreamUrl(e.target.value)}
                      placeholder="https://zoom.us/j/... or https://meet.google.com/..."
                      className="w-full rounded-xl border border-[#E2E8F0] bg-white py-2 pr-3 pl-9 text-xs outline-none focus:border-[#1041F0]"
                    />
                  </div>
                </div>
              </div>
            ) : null}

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

            {/* Event Poster / Flier Uploader + Pexels Gallery */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#0F172A]">Event Poster / Flier</span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F6F8FC] px-2.5 py-1 text-xs font-semibold text-[#1041F0] hover:bg-blue-50">
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Upload Local Flier
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleLocalFileUpload(e, setPosterUrl)}
                    className="hidden"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {PEXELS_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setPosterUrl(preset.url)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      posterUrl === preset.url
                        ? 'border-[#1041F0] bg-[#1041F0] text-white'
                        : 'border-[#E2E8F0] bg-[#F6F8FC] text-[#475569]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={posterUrl}
                onChange={(e) => setPosterUrl(e.target.value)}
                placeholder="Paste poster/flier URL or upload local image above"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-xs text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
              />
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

            {/* Theme Color Swatches + Flash Sale Toggle */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
                  Event Page Theme Color
                </span>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  {THEME_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.label}
                      onClick={() => setThemeColor(swatch.hex)}
                      style={{ backgroundColor: swatch.hex }}
                      className={`h-8 w-8 rounded-full border border-slate-300 transition-transform ${
                        themeColor === swatch.hex ? 'scale-110 ring-2 ring-[#1041F0] ring-offset-2' : 'opacity-85'
                      }`}
                    />
                  ))}
                </div>
              </div>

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
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
              <label className="flex cursor-pointer items-center gap-2.5 text-xs font-bold text-amber-950">
                <input
                  type="checkbox"
                  checked={isFlashSale}
                  onChange={(e) => setIsFlashSale(e.target.checked)}
                  className="accent-amber-500"
                />
                <Flame className="h-4 w-4 text-amber-600" strokeWidth={2} />
                Pin to Priority Flash Sale Banner &amp; Top of Storefront
              </label>
              {isFlashSale ? (
                <input
                  type="text"
                  value={flashSaleLabel}
                  onChange={(e) => setFlashSaleLabel(e.target.value)}
                  placeholder="FLASH SALE • 30% OFF"
                  className="mt-2.5 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 font-mono text-xs outline-none focus:border-[#1041F0]"
                />
              ) : null}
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

      {/* Tab 3: Manage Seats, Promo Discounts & Ticket Announcements */}
      {activeTab === 'seats' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="min-w-[260px] flex-1">
              <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Selected Event</label>
              <select
                value={resolvedSeatEventId}
                onChange={(e) => setSeatEventId(e.target.value)}
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-sm text-[#0F172A] outline-none focus:border-[#1041F0]"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={String(ev.id)}>
                    #{ev.id} — {ev.title} ({ev.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-4 font-mono text-xs">
              <div className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-center">
                <span className="text-[10px] text-[#94A3B8]">TOTAL SEATS</span>
                <p className="text-base font-bold text-[#0F172A]">{seatCounts.total}</p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-center">
                <span className="text-[10px] text-[#10B981]">AVAILABLE</span>
                <p className="text-base font-bold text-[#10B981]">{seatCounts.available}</p>
              </div>
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-center">
                <span className="text-[10px] text-red-600">BOOKED</span>
                <p className="text-base font-bold text-red-600">{seatCounts.booked}</p>
              </div>
            </div>
          </div>

          {seatSummary && seatSummary.tiers.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {seatSummary.tiers.map((tier) => (
                <div
                  key={tier.section}
                  className="rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 font-mono text-xs shadow-2xs"
                >
                  <span className="font-bold text-[#0F172A]">{tier.section.replace('_', ' ')}</span>
                  <span className="ml-2 text-[#10B981]">{tier.available} left</span>
                  <span className="ml-1.5 text-[#94A3B8]">/ {tier.total}</span>
                </div>
              ))}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* 1. Quick + Add More Seats */}
            <form
              onSubmit={handleGenerateSeats}
              className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs"
            >
              <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                <Grid3X3 className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                + Add More Seats
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Tier</label>
                  <select
                    value={seatType}
                    onChange={(e) => setSeatType(e.target.value as SeatType)}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs outline-none focus:border-[#1041F0]"
                  >
                    <option value="VVIP">VVIP</option>
                    <option value="VIP">VIP</option>
                    <option value="STANDARD">STANDARD</option>
                    <option value="EARLY_BIRD">EARLY_BIRD</option>
                    <option value="AT_GATE">AT_GATE</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Price (KES)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={seatPrice}
                    onChange={(e) => setSeatPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs outline-none focus:border-[#1041F0]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#0F172A]">Row</label>
                  <input
                    type="text"
                    maxLength={1}
                    required
                    value={rowPrefix}
                    onChange={(e) => setRowPrefix(e.target.value.toUpperCase())}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs uppercase outline-none focus:border-[#1041F0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#0F172A]">Rows</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    required
                    value={rowCount}
                    onChange={(e) => setRowCount(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs outline-none focus:border-[#1041F0]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-[#0F172A]">Seats/Row</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={seatsPerRow}
                    onChange={(e) => setSeatsPerRow(Number(e.target.value))}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs outline-none focus:border-[#1041F0]"
                  />
                </div>
              </div>
              {seatProgress ? (
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-[#1041F0] transition-all"
                    style={{ width: `${(seatProgress.done / seatProgress.total) * 100}%` }}
                  />
                </div>
              ) : null}
              <button
                type="submit"
                disabled={isGeneratingSeats || !resolvedSeatEventId}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] py-2.5 text-xs font-semibold text-white hover:bg-[#0B32C4] disabled:opacity-50"
              >
                {isGeneratingSeats ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                Add {rowCount * seatsPerRow} Seats
              </button>
            </form>

            {/* 2. Promo Discounts Manager */}
            <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                <Tag className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                Promo Discounts
              </h2>
              <form onSubmit={handleCreateDiscount} className="space-y-3">
                <input
                  type="text"
                  required
                  value={discountCode}
                  onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. VIP20)"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs uppercase outline-none focus:border-[#1041F0]"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    required
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Number(e.target.value))}
                    placeholder="% Off"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs outline-none focus:border-[#1041F0]"
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    value={discountMaxUses}
                    onChange={(e) => setDiscountMaxUses(Number(e.target.value))}
                    placeholder="Max uses"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs outline-none focus:border-[#1041F0]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isCreatingDiscount || !resolvedSeatEventId}
                  className="w-full rounded-xl bg-[#1041F0] py-2.5 text-xs font-semibold text-white hover:bg-[#0B32C4] disabled:opacity-50"
                >
                  {isCreatingDiscount ? 'Saving...' : 'Create Promo Code'}
                </button>
              </form>

              <div className="space-y-2 border-t border-[#E2E8F0] pt-3">
                {eventDiscounts.length === 0 ? (
                  <p className="text-xs text-[#94A3B8]">No active promo codes yet.</p>
                ) : (
                  eventDiscounts.map((d) => (
                    <div
                      key={d.id}
                      className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-mono font-bold text-[#1041F0]">{d.code}</span>
                        <span className="ml-2 text-[#475569]">
                          {d.discountPercent}% off ({d.usedCount}/{d.maxUses})
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard.writeText(d.code);
                          showToast({ variant: 'info', title: 'Copied', message: `${d.code} copied.` });
                        }}
                        className="rounded p-1 text-[#475569] hover:text-[#1041F0]"
                        aria-label={`Copy ${d.code}`}
                      >
                        <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* 3. Ticket-Specific Announcements */}
            <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#0F172A]">
                <Megaphone className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                Ticket Announcements
              </h2>
              <form onSubmit={handleCreateAnnouncement} className="space-y-3">
                <input
                  type="text"
                  required
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  placeholder="Title (e.g. VVIP Gate Opens Early)"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 text-xs outline-none focus:border-[#1041F0]"
                />
                <input
                  type="text"
                  value={annTarget}
                  onChange={(e) => setAnnTarget(e.target.value.toUpperCase())}
                  placeholder="ALL, VVIP, VIP, STANDARD, EARLY_BIRD, AT_GATE"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs uppercase outline-none focus:border-[#1041F0]"
                />
                <textarea
                  rows={2}
                  required
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                  placeholder="Message for ticket holders..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 text-xs outline-none focus:border-[#1041F0]"
                />
                <button
                  type="submit"
                  disabled={isCreatingAnn || !resolvedSeatEventId}
                  className="w-full rounded-xl bg-[#0B1536] py-2.5 text-xs font-semibold text-white hover:bg-[#1041F0] disabled:opacity-50"
                >
                  {isCreatingAnn ? 'Broadcasting...' : 'Publish Announcement'}
                </button>
              </form>

              <div className="max-h-40 space-y-2 overflow-y-auto border-t border-[#E2E8F0] pt-3">
                {eventAnnouncements.map((a) => (
                  <div key={a.id} className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0F172A]">{a.title}</span>
                      <span className="rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[10px] text-[#1041F0]">
                        {a.targetSection}
                      </span>
                    </div>
                    <p className="mt-1 text-[#475569]">{a.message}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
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

      {/* Edit Event, Poster, Theme & Stream Modal */}
      {editingEvent ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B1536]/55 p-4 backdrop-blur-xs">
          <div className="my-auto w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F172A]">Edit Event (#{editingEvent.id})</h3>
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <form onSubmit={handleUpdateEvent} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-sm outline-none focus:border-[#1041F0]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Location Mode</label>
                  <select
                    value={editLocationType}
                    onChange={(e) => setEditLocationType(e.target.value as LocationType)}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 font-mono text-xs outline-none focus:border-[#1041F0]"
                  >
                    <option value="IN_PERSON">In-Person</option>
                    <option value="ONLINE">Online</option>
                    <option value="HYBRID">Hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Category</label>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 text-xs outline-none focus:border-[#1041F0]"
                  >
                    {EVENT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Venue</label>
                <select
                  value={editVenueId}
                  onChange={(e) => setEditVenueId(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-sm outline-none focus:border-[#1041F0]"
                >
                  {venues.map((v) => (
                    <option key={v.id} value={String(v.id)}>
                      {v.name} ({v.city})
                    </option>
                  ))}
                </select>
              </div>
              {editLocationType !== 'IN_PERSON' ? (
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={editStreamPlatform}
                    onChange={(e) => setEditStreamPlatform(e.target.value as StreamPlatform)}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-2.5 py-2 text-xs font-semibold outline-none"
                  >
                    <option value="ZOOM">Zoom</option>
                    <option value="GOOGLE_MEET">Google Meet</option>
                    <option value="YOUTUBE_LIVE">YouTube Live</option>
                    <option value="CUSTOM">Custom</option>
                  </select>
                  <input
                    type="url"
                    value={editStreamUrl}
                    onChange={(e) => setEditStreamUrl(e.target.value)}
                    placeholder="Meeting / Stream URL"
                    className="col-span-2 rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 text-xs outline-none focus:border-[#1041F0]"
                  />
                </div>
              ) : null}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#0F172A]">Poster / Flier URL</label>
                  <label className="cursor-pointer text-[11px] font-semibold text-[#1041F0] hover:underline">
                    Upload file
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleLocalFileUpload(e, setEditPosterUrl)}
                      className="hidden"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={editPosterUrl}
                  onChange={(e) => setEditPosterUrl(e.target.value)}
                  placeholder="https://images.pexels.com/..."
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-xs outline-none focus:border-[#1041F0]"
                />
              </div>
              <div>
                <span className="mb-1 block text-xs font-semibold text-[#0F172A]">Theme Color</span>
                <div className="flex flex-wrap gap-2">
                  {THEME_SWATCHES.map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      title={sw.label}
                      onClick={() => setEditThemeColor(sw.hex)}
                      style={{ backgroundColor: sw.hex }}
                      className={`h-7 w-7 rounded-full border border-slate-300 ${
                        editThemeColor === sw.hex ? 'scale-110 ring-2 ring-[#1041F0] ring-offset-2' : 'opacity-80'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F172A]">Description</label>
                <textarea
                  rows={2}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2 text-sm outline-none focus:border-[#1041F0]"
                />
              </div>
              <button
                type="submit"
                disabled={isUpdatingEvent}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] py-2.5 text-sm font-semibold text-white hover:bg-[#0B32C4] disabled:opacity-50"
              >
                {isUpdatingEvent ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save Changes
              </button>
            </form>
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
