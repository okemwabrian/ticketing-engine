import { useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Building2,
  Calendar,
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Flame,
  Grid3X3,
  HelpCircle,
  KeyRound,
  LifeBuoy,
  LogOut,
  Menu,
  Rocket,
  Search,
  Settings,
  Ticket,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../lib/formatters';
import { bookingService } from '../services/bookingService';
import { eventService } from '../services/eventService';
import { EventPulseLogo } from './EventPulseLogo';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');

  // Fetch active flash sale event for the top announcement ticker
  const { data: flashSalePage } = useQuery({
    queryKey: ['flashSaleBanner'],
    queryFn: () => eventService.getEvents({ flashSaleOnly: true, page: 0, size: 1 }),
  });

  const flashEvent = flashSalePage?.content?.[0];

  const { data: publicEventsMeta } = useQuery({
    queryKey: ['events', 0, 1],
    queryFn: () => eventService.getEvents(0, 1),
    enabled: drawerOpen,
  });

  const { data: myBookings = [] } = useQuery({
    queryKey: ['myBookings'],
    queryFn: () => bookingService.getMyBookings(),
    enabled: drawerOpen && isAuthenticated,
  });

  const { data: organizerEvents = [] } = useQuery({
    queryKey: ['organizerEvents'],
    queryFn: () => eventService.getOrganizerEvents(),
    enabled: drawerOpen && user?.role === 'ORGANIZER',
  });

  const { data: organizerCustomers } = useQuery({
    queryKey: ['organizerCustomers'],
    queryFn: () => bookingService.getOrganizerCustomers(),
    enabled: drawerOpen && user?.role === 'ORGANIZER',
  });

  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    navigate('/login');
  };

  const handleHeaderSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = headerSearch.trim();
    navigate(q ? `/?q=${encodeURIComponent(q)}` : '/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'bg-white/15 text-white' : 'text-blue-100 hover:bg-white/10 hover:text-white'
    }`;

  const drawerLinkClass =
    'flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-white/10';

  return (
    <>
      {/* Top Dark Flash Sale Ticker */}
      {flashEvent ? (
        <div className="no-print bg-[#070B14] px-4 py-2 text-center text-xs text-white">
          <Link
            to={`/events/${flashEvent.id}`}
            className="inline-flex items-center justify-center gap-2 font-medium hover:text-amber-300"
          >
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-950">
              <Flame className="h-3 w-3" strokeWidth={2} />
              FLASH SALE
            </span>
            <span>
              {flashEvent.flashSaleLabel ? `${flashEvent.flashSaleLabel} • ` : ''}
              <strong>{flashEvent.title}</strong> — Grab tickets before prices rise
            </span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Link>
        </div>
      ) : null}

      <header className="no-print sticky top-0 z-40 bg-[#1041F0] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-5">
            <Link to="/" className="shrink-0">
              <EventPulseLogo variant="light" size="md" />
            </Link>

            <nav className="hidden items-center gap-1 lg:flex">
              <NavLink to="/" end className={navLinkClass}>
                Discover
              </NavLink>
              {isAuthenticated ? (
                <NavLink to="/bookings" className={navLinkClass}>
                  My Tickets
                </NavLink>
              ) : null}
              {user?.role === 'ORGANIZER' ? (
                <NavLink to="/organizer" className={navLinkClass}>
                  Studio
                </NavLink>
              ) : isAuthenticated ? (
                <NavLink to="/become-organizer" className={navLinkClass}>
                  Become an Organizer
                </NavLink>
              ) : null}
              <NavLink to="/help" className={navLinkClass}>
                Help
              </NavLink>
            </nav>
          </div>

          {/* Centered Pill Search Input */}
          <form onSubmit={handleHeaderSearch} className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-blue-200"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={headerSearch}
                onChange={(e) => setHeaderSearch(e.target.value)}
                placeholder="Search events, venues, cities, categories..."
                className="w-full rounded-full border border-white/20 bg-white/15 py-1.5 pr-4 pl-10 text-xs text-white placeholder-blue-200 outline-none transition-colors focus:border-white/50 focus:bg-white focus:text-[#0F172A] focus:placeholder-[#94A3B8]"
              />
            </div>
          </form>

          <div className="flex items-center gap-2.5">
            {isAuthenticated && user ? (
              <div className="hidden items-center gap-2 rounded-full bg-[#0B32C4] px-3 py-1 sm:flex">
                <span className="text-xs font-semibold text-white">{user.fullName}</span>
                <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-blue-100">
                  {user.role}
                </span>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-100 transition-colors hover:bg-white/10 hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1041F0] shadow-xs transition-colors hover:bg-blue-50"
                >
                  Register
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-white transition-colors hover:bg-white/15"
            >
              <Menu className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-Over Cobalt Navigation Drawer */}
      {drawerOpen ? (
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-[#0B1536]/55 backdrop-blur-xs">
          <div className="flex h-full w-85 max-w-full flex-col justify-between bg-[#1041F0] p-5 text-white shadow-2xl">
            <div className="space-y-5 overflow-y-auto pr-1">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <EventPulseLogo variant="light" size="sm" />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-lg p-1.5 text-blue-100 hover:bg-white/15 hover:text-white"
                  aria-label="Close navigation menu"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>

              {user?.role === 'ORGANIZER' && organizerCustomers ? (
                <div className="rounded-2xl border border-white/15 bg-[#0B32C4]/70 p-3">
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div>
                      <span className="text-blue-200">Tickets Sold</span>
                      <p className="text-sm font-bold text-white">{organizerCustomers.totalTickets}</p>
                    </div>
                    <div>
                      <span className="text-blue-200">Revenue</span>
                      <p className="text-sm font-bold text-emerald-300">
                        {formatCurrency(organizerCustomers.totalRevenue)}
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="space-y-1">
                <p className="px-3 font-mono text-[10px] font-semibold tracking-wider text-blue-200 uppercase">
                  Ticketing
                </p>
                <Link to="/" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                  <span className="flex items-center gap-3">
                    <Calendar className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                    Discover Events
                  </span>
                  <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px]">
                    {publicEventsMeta?.totalElements ?? 0}
                  </span>
                </Link>

                {isAuthenticated ? (
                  <Link to="/bookings" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                    <span className="flex items-center gap-3">
                      <Ticket className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                      My Tickets &amp; Holds
                    </span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px]">
                      {myBookings.length}
                    </span>
                  </Link>
                ) : null}

                <Link to="/help" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                  <span className="flex items-center gap-3">
                    <KeyRound className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                    Recover Lost Ticket
                  </span>
                </Link>

                <Link to="/help" onClick={() => setDrawerOpen(false)} className={drawerLinkClass}>
                  <span className="flex items-center gap-3">
                    <HelpCircle className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                    Help &amp; FAQ
                  </span>
                </Link>

                {isAuthenticated && user?.role !== 'ORGANIZER' ? (
                  <Link
                    to="/become-organizer"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center justify-between rounded-xl bg-white/15 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-white/20"
                  >
                    <span className="flex items-center gap-3">
                      <Building2 className="h-4 w-4 text-amber-300" strokeWidth={1.75} />
                      Become an Organizer
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-amber-300" strokeWidth={2} />
                  </Link>
                ) : null}
              </div>

              {user?.role === 'ORGANIZER' ? (
                <div className="space-y-1 border-t border-white/15 pt-4">
                  <p className="px-3 font-mono text-[10px] font-semibold tracking-wider text-blue-200 uppercase">
                    Organizer Studio
                  </p>
                  <Link
                    to="/organizer?tab=events"
                    onClick={() => setDrawerOpen(false)}
                    className={drawerLinkClass}
                  >
                    <span className="flex items-center gap-3">
                      <Rocket className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                      Events &amp; Publishing
                    </span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px]">
                      {organizerEvents.length}
                    </span>
                  </Link>

                  <Link
                    to="/organizer?tab=create"
                    onClick={() => setDrawerOpen(false)}
                    className={drawerLinkClass}
                  >
                    <span className="flex items-center gap-3">
                      <CalendarPlus className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                      Create New Event
                    </span>
                  </Link>

                  <Link
                    to="/organizer?tab=seats"
                    onClick={() => setDrawerOpen(false)}
                    className={drawerLinkClass}
                  >
                    <span className="flex items-center gap-3">
                      <Grid3X3 className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                      Seat Map, Promos &amp; Alerts
                    </span>
                  </Link>

                  <Link
                    to="/organizer?tab=customers"
                    onClick={() => setDrawerOpen(false)}
                    className={drawerLinkClass}
                  >
                    <span className="flex items-center gap-3">
                      <Users className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                      All Customers
                    </span>
                    <span className="rounded-full bg-white/15 px-2 py-0.5 font-mono text-[10px]">
                      {organizerCustomers?.totalCustomers ?? 0}
                    </span>
                  </Link>

                  <div>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen((prev) => !prev)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-white hover:bg-white/10"
                    >
                      <span className="flex items-center gap-3">
                        <Settings className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                        Settings
                      </span>
                      {settingsOpen ? (
                        <ChevronDown className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                      )}
                    </button>

                    {settingsOpen ? (
                      <div className="mt-1 ml-6 space-y-1 border-l border-white/20 pl-3 text-xs text-blue-100">
                        <Link
                          to="/become-organizer"
                          onClick={() => setDrawerOpen(false)}
                          className="block rounded-lg px-2.5 py-2 hover:bg-white/10 hover:text-white"
                        >
                          Edit Organizer Profile
                        </Link>
                        <Link
                          to="/organizer"
                          onClick={() => setDrawerOpen(false)}
                          className="block rounded-lg px-2.5 py-2 hover:bg-white/10 hover:text-white"
                        >
                          Organiser settings
                        </Link>
                        <div className="flex items-center justify-between rounded-lg px-2.5 py-2 opacity-85">
                          <span>Billing &amp; Payments</span>
                          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px]">Sandbox</span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg px-2.5 py-2 opacity-85">
                          <span>Payouts</span>
                          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px]">Coming Soon</span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-2 border-t border-white/15 pt-4">
              {isAuthenticated && user ? (
                <>
                  <div className="flex items-center justify-between rounded-xl bg-[#0B32C4]/70 px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-white">{user.fullName}</p>
                      <p className="truncate font-mono text-[10px] text-blue-200">{user.email}</p>
                    </div>
                    <span className="ml-2 rounded-md bg-white/15 px-2 py-0.5 font-mono text-[10px] font-bold">
                      {user.role}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/25 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.75} />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setDrawerOpen(false)}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/30 py-2 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    <User className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setDrawerOpen(false)}
                    className="flex-1 rounded-xl bg-white py-2 text-center text-xs font-semibold text-[#1041F0] hover:bg-blue-50"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* Floating Cobalt Support Launcher */}
      <div className="no-print fixed right-5 bottom-5 z-40">
        {supportOpen ? (
          <div className="mb-3 w-72 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#0F172A]">Need Ticket Help?</h4>
              <button
                type="button"
                onClick={() => setSupportOpen(false)}
                className="rounded p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
            <p className="mt-1.5 text-xs text-[#475569]">
              Lost your QR code or booking reference? Recover your confirmed ticket instantly in the Help Center.
            </p>
            <div className="mt-3 flex flex-col gap-2">
              <Link
                to="/help"
                onClick={() => setSupportOpen(false)}
                className="rounded-xl bg-[#1041F0] px-3 py-2 text-center text-xs font-semibold text-white hover:bg-[#0B32C4]"
              >
                Open Ticket Recovery &amp; FAQ
              </Link>
              <a
                href="http://localhost:8080/swagger-ui.html"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
                API Documentation
              </a>
            </div>
          </div>
        ) : null}

        <button
          type="button"
          onClick={() => setSupportOpen((prev) => !prev)}
          aria-label="Open support and ticket recovery"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1041F0] text-white shadow-lg shadow-[#1041F0]/35 transition-transform hover:scale-105 hover:bg-[#0B32C4]"
        >
          <LifeBuoy className="h-5 w-5" strokeWidth={1.75} />
        </button>
      </div>
    </>
  );
}
