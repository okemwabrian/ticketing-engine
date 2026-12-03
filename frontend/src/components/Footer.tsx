import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { EventPulseLogo } from './EventPulseLogo';

export function Footer() {
  const { showToast } = useToast();
  const [dropEmail, setDropEmail] = useState('');

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!dropEmail.trim()) return;
    showToast({
      variant: 'success',
      title: 'Subscribed to Friday Drops',
      message: `${dropEmail.trim()} will receive weekly Nairobi & Kenya event picks.`,
    });
    setDropEmail('');
  };

  return (
    <footer className="no-print mt-16 bg-[#070B14] text-slate-300">
      {/* Weekend Drop Banner */}
      <div className="border-b border-white/10 bg-gradient-to-r from-[#0B1536] via-[#070B14] to-[#1041F0]/25 px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-xl space-y-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-widest text-blue-300 uppercase">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
              FRIDAY DROPS
            </span>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">What&apos;s on this weekend?</h2>
            <p className="text-sm text-slate-400">
              Get curated concerts, comedy nights, tech summits, and flash-sale drops delivered every Friday morning.
            </p>
          </div>

          <form onSubmit={handleSubscribe} className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row">
            <input
              type="email"
              required
              value={dropEmail}
              onChange={(e) => setDropEmail(e.target.value)}
              placeholder="you@example.com"
              className="flex-1 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm text-white placeholder-slate-400 outline-none focus:border-[#1041F0] focus:bg-white/15"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0B32C4]"
            >
              Join Drops
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </form>
        </div>
      </div>

      {/* Multi-Column Editorial Footer */}
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="space-y-4 lg:col-span-5">
          <EventPulseLogo variant="light" size="md" />
          <p className="max-w-sm text-sm leading-relaxed text-slate-400">
            Built for Kenya. Paid in KES. Made for the way we actually go out.
          </p>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-xs text-slate-200">
            Kenya · KES
          </span>
        </div>

        <div className="space-y-3 text-sm lg:col-span-2">
          <p className="font-mono text-xs font-bold tracking-wider text-white uppercase">Discover</p>
          <ul className="space-y-2 text-slate-400">
            <li>
              <Link to="/" className="hover:text-white">
                All Events
              </Link>
            </li>
            <li>
              <Link to="/?flashSaleOnly=true" className="hover:text-white">
                Flash Sales
              </Link>
            </li>
            <li>
              <Link to="/?hasLiveStream=true" className="hover:text-white">
                Online &amp; Live Streams
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3 text-sm lg:col-span-3">
          <p className="font-mono text-xs font-bold tracking-wider text-white uppercase">Organisers</p>
          <ul className="space-y-2 text-slate-400">
            <li>
              <Link to="/organizer" className="hover:text-white">
                Organizer Studio
              </Link>
            </li>
            <li>
              <Link to="/organizer?tab=create" className="hover:text-white">
                Create an Event
              </Link>
            </li>
            <li>
              <Link to="/organizer?tab=customers" className="hover:text-white">
                Customer Analytics
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3 text-sm lg:col-span-2">
          <p className="font-mono text-xs font-bold tracking-wider text-white uppercase">Help</p>
          <ul className="space-y-2 text-slate-400">
            <li>
              <Link to="/help" className="hover:text-white">
                Help &amp; FAQ
              </Link>
            </li>
            <li>
              <Link to="/help" className="hover:text-white">
                Recover Tickets
              </Link>
            </li>
            <li>
              <Link to="/bookings" className="hover:text-white">
                My Tickets
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 px-4 py-5 text-center font-mono text-xs text-slate-500">
        © {new Date().getFullYear()} EventPulse Ticketing Engine. All rights reserved.
      </div>
    </footer>
  );
}
