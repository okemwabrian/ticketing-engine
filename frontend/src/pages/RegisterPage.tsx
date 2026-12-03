import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarPlus, Loader2, Lock, Mail, Ticket } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { EventPulseLogo } from '../components/EventPulseLogo';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/axios';
import type { UserRole } from '../types/api';

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [familyName, setFamilyName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('ATTENDEE');
  const [googleNotice, setGoogleNotice] = useState(false);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const fullName = `${firstName.trim()} ${familyName.trim()}`.trim();

    try {
      const profile = await register({
        fullName,
        email: email.trim(),
        password,
        role,
      });
      navigate(profile.role === 'ORGANIZER' ? '/organizer' : '/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ message: err.message, status: err.status });
      } else {
        setError({ message: err instanceof Error ? err.message : 'Unable to register account.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-lg items-center px-4 py-10">
      <div className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <EventPulseLogo variant="dark" size="lg" />
          <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Create your EventPulse account</h1>
          <p className="mt-1 text-xs text-[#475569]">Free instant setup for ticket buyers and event organisers</p>
        </div>

        <button
          type="button"
          onClick={() => setGoogleNotice(true)}
          className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F6F8FC]"
        >
          <GoogleIcon />
          Continue with Google
        </button>

        {googleNotice ? (
          <AlertBanner
            variant="info"
            title="Google OAuth2 Staged"
            message="Google OAuth2 Sign-In is staged for production deployment. Sign in with email & password to test immediately."
            onDismiss={() => setGoogleNotice(false)}
            className="mt-4"
          />
        ) : null}

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-[#E2E8F0]" />
          <span className="text-xs font-medium text-[#94A3B8]">or</span>
          <div className="h-px flex-1 bg-[#E2E8F0]" />
        </div>

        {error ? (
          <AlertBanner
            variant="error"
            title="Registration Error"
            httpStatus={error.status}
            message={error.message}
            onDismiss={() => setError(null)}
            className="mb-4"
          />
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-first" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
                First Name
              </label>
              <input
                id="reg-first"
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="Brian"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-colors focus:border-[#1041F0] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="reg-family" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
                Family Name
              </label>
              <input
                id="reg-family"
                type="text"
                required
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                placeholder="Okemwa"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-colors focus:border-[#1041F0] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                strokeWidth={1.75}
              />
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="brian@gmail.com"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-colors focus:border-[#1041F0] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                strokeWidth={1.75}
              />
              <input
                id="reg-password"
                type="password"
                required
                minLength={4}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 4 characters"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-colors focus:border-[#1041F0] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-semibold text-[#0F172A]">I want to use EventPulse as a:</span>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setRole('ATTENDEE')}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  role === 'ATTENDEE'
                    ? 'border-[#1041F0] bg-[#1041F0]/5 ring-1 ring-[#1041F0]'
                    : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                  <Ticket className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                  Ticket buyer
                </span>
                <span className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                  Discover events, view your QR tickets, and download receipts
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole('ORGANIZER')}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                  role === 'ORGANIZER'
                    ? 'border-[#1041F0] bg-[#1041F0]/5 ring-1 ring-[#1041F0]'
                    : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                }`}
              >
                <span className="flex items-center gap-2 text-xs font-bold text-[#0F172A]">
                  <CalendarPlus className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                  Event organiser
                </span>
                <span className="mt-1 text-[11px] leading-relaxed text-[#475569]">
                  Publish events, configure seat maps, and track attendees
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0B32C4] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} /> : null}
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#475569]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#1041F0] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
