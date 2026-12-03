import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, Lock, Mail } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { EventPulseLogo } from '../components/EventPulseLogo';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../lib/axios';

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

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [googleNotice, setGoogleNotice] = useState(false);
  const [error, setError] = useState<{ message: string; status?: number } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ message: err.message, status: err.status });
      } else {
        setError({ message: err instanceof Error ? err.message : 'Unable to sign in.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
        <div className="mb-6 flex flex-col items-center text-center">
          <EventPulseLogo variant="dark" size="lg" />
          <h1 className="mt-4 text-xl font-bold text-[#0F172A]">Sign in to your account</h1>
          <p className="mt-1 text-xs text-[#475569]">Access live seat reservations, QR tickets, and Studio</p>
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
            title="Authentication Failed"
            httpStatus={error.status}
            message={error.message}
            onDismiss={() => setError(null)}
            className="mb-4"
          />
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
              Email Address
            </label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                strokeWidth={1.75}
              />
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alice@gmail.com"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-colors focus:border-[#1041F0] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
              Password
            </label>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                strokeWidth={1.75}
              />
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] placeholder-[#94A3B8] outline-none transition-colors focus:border-[#1041F0] focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0B32C4] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} /> : null}
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#475569]">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-[#1041F0] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
