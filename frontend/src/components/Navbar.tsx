import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  LifeBuoy,
  LogOut,
  Menu,
  Settings,
  Ticket,
  User,
  Users,
  X,
} from 'lucide-react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { EventPulseLogo } from './EventPulseLogo';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    const checkHealth = async () => {
      try {
        await axios.get('/api/v1/events', { params: { page: 0, size: 1 }, timeout: 4000 });
        if (active) setBackendOnline(true);
      } catch {
        if (active) setBackendOnline(false);
      }
    };

    void checkHealth();
    const interval = window.setInterval(() => void checkHealth(), 30000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
      isActive ? 'bg-white/15 text-white' : 'text-blue-100 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <>
      <header className="no-print sticky top-0 z-40 bg-[#1041F0] text-white shadow-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-3">
              <EventPulseLogo variant="light" size="md" />
            </Link>

            <nav className="hidden items-center gap-1 md:flex">
              <NavLink to="/" end className={navLinkClass}>
                Discover Events
              </NavLink>
              {isAuthenticated ? (
                <NavLink to="/bookings" className={navLinkClass}>
                  My Tickets
                </NavLink>
              ) : null}
              {user?.role === 'ORGANIZER' ? (
                <NavLink to="/organizer" className={navLinkClass}>
                  Organizer Studio
                </NavLink>
              ) : null}
              <NavLink to="/help" className={navLinkClass}>
                Help &amp; FAQ
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              title={backendOnline === true ? 'Spring Boot API Connected' : 'API Status'}
              className="hidden items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-blue-100 sm:inline-flex"
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendOnline === true
                    ? 'bg-[#10B981]'
                    : backendOnline === false
                      ? 'bg-rose-400'
                      : 'bg-amber-300 animate-pulse'
                }`}
              />
              {backendOnline === true ? 'API LIVE' : backendOnline === false ? 'OFFLINE' : 'SYNC'}
            </span>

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
        <div className="no-print fixed inset-0 z-50 flex justify-end bg-[#0B1536]/50 backdrop-blur-xs">
          <div className="flex h-full w-80 max-w-full flex-col justify-between bg-[#1041F0] p-6 text-white shadow-2xl">
            <div className="space-y-6 overflow-y-auto">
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

              <div className="space-y-1">
                <Link
                  to="/"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white hover:bg-white/10"
                >
                  <Calendar className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                  Events
                </Link>

                {user?.role === 'ORGANIZER' ? (
                  <Link
                    to="/organizer?tab=customers"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white hover:bg-white/10"
                  >
                    <Users className="h-4 w-4 text-blue-200" strokeWidth={1.75} />
                    Customers
                  </Link>
                ) : null}

                {user?.role === 'ORGANIZER' ? (
                  <div>
                    <button
                      type="button"
                      onClick={() => setSettingsOpen((prev) => !prev)}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-white hover:bg-white/10"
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
                          to="/organizer"
                          onClick={() => setDrawerOpen(false)}
                          className="block rounded-lg px-2.5 py-2 hover:bg-white/10 hover:text-white"
                        >
                          Organiser settings
                        </Link>
                        <div className="flex items-center justify-between rounded-lg px-2.5 py-2 opacity-80">
                          <span>Billing &amp; Payments</span>
                          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px]">Sandbox</span>
                        </div>
                        <div className="flex items-center justify-between rounded-lg px-2.5 py-2 opacity-80">
                          <span>Payouts</span>
                          <span className="rounded bg-white/15 px-1.5 py-0.5 font-mono text-[9px]">Coming Soon</span>
                        </div>
                        <div className="rounded-lg px-2.5 py-2 opacity-75">Users &amp; Roles</div>
                        <div className="rounded-lg px-2.5 py-2 opacity-75">Emails &amp; Receipts</div>
                        <div className="rounded-lg px-2.5 py-2 opacity-75">Integrations</div>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>

            <div className="space-y-1 border-t border-white/15 pt-4">
              <Link
                to="/help"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-blue-100 hover:bg-white/10 hover:text-white"
              >
                <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
                Help &amp; Docs
              </Link>

              {isAuthenticated ? (
                <>
                  <Link
                    to="/bookings"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-blue-100 hover:bg-white/10 hover:text-white"
                  >
                    <Ticket className="h-4 w-4" strokeWidth={1.75} />
                    My Tickets
                  </Link>
                  <div className="flex items-center gap-3 rounded-xl px-3 py-2 text-xs text-blue-100/90">
                    <User className="h-4 w-4" strokeWidth={1.75} />
                    <span className="truncate">{user?.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-blue-100 hover:bg-white/10 hover:text-white"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.75} />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="flex gap-2 pt-2">
                  <Link
                    to="/login"
                    onClick={() => setDrawerOpen(false)}
                    className="flex-1 rounded-xl border border-white/30 py-2 text-center text-xs font-semibold text-white hover:bg-white/10"
                  >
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
                className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3 py-2 text-center text-xs font-semibold text-[#0F172A] hover:bg-slate-100"
              >
                Swagger API Docs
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
