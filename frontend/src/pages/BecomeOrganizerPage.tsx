import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ApiError } from '../lib/axios';
import { organizerService } from '../services/organizerService';
import type { MpesaPayoutType, SellerType } from '../types/api';

const COUNTRIES = ['Kenya', 'Uganda', 'Tanzania', 'Rwanda', 'Nigeria', 'South Africa', 'Other'];

export function BecomeOrganizerPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, upgradeSession } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState<1 | 2>(1);
  const [sellerType, setSellerType] = useState<SellerType>('INDIVIDUAL');
  const [organizationName, setOrganizationName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [shortBio, setShortBio] = useState('');
  const [location, setLocation] = useState('Nairobi, Kenya');
  const [country, setCountry] = useState('Kenya');
  const [mpesaPayoutType, setMpesaPayoutType] = useState<MpesaPayoutType>('PHONE');
  const [mpesaPayoutNumber, setMpesaPayoutNumber] = useState('');
  const [agreementSigned, setAgreementSigned] = useState(false);
  const [agreementSignedName, setAgreementSignedName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { data: existingProfile } = useQuery({
    queryKey: ['myOrganizerProfile'],
    queryFn: () => organizerService.getMyProfile(),
  });

  useEffect(() => {
    if (existingProfile) {
      setSellerType(existingProfile.sellerType);
      setOrganizationName(existingProfile.organizationName);
      setLogoUrl(existingProfile.logoUrl || '');
      setShortBio(existingProfile.shortBio || '');
      setLocation(existingProfile.location);
      setCountry(existingProfile.country || 'Kenya');
      setMpesaPayoutType(existingProfile.mpesaPayoutType || 'PHONE');
      setMpesaPayoutNumber(existingProfile.mpesaPayoutNumber || '');
      setAgreementSigned(existingProfile.agreementSigned);
      setAgreementSignedName(existingProfile.agreementSignedName || user?.fullName || '');
    } else if (user?.fullName && !agreementSignedName) {
      setAgreementSignedName(user.fullName);
    }
  }, [existingProfile, user?.fullName, agreementSignedName]);

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      showToast({
        variant: 'error',
        title: 'Invalid File Type',
        message: 'Please upload a JPG or PNG image.',
      });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      showToast({
        variant: 'error',
        title: 'File Too Large',
        message: 'Logo must be 2MB or smaller.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAdvanceToAgreement = (e: FormEvent) => {
    e.preventDefault();
    if (!organizationName.trim() || !location.trim()) {
      showToast({
        variant: 'warning',
        title: 'Missing Details',
        message: 'Please enter your organization name and location.',
      });
      return;
    }
    setStep(2);
  };

  const handleCompleteOnboarding = async (e: FormEvent) => {
    e.preventDefault();
    if (!agreementSigned || !agreementSignedName.trim()) {
      showToast({
        variant: 'warning',
        title: 'Signature Required',
        message: 'Please accept the agreement and type your full legal name.',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await organizerService.upsertProfile({
        sellerType,
        organizationName: organizationName.trim(),
        logoUrl: logoUrl || undefined,
        shortBio: shortBio.trim() || undefined,
        location: location.trim(),
        country,
        mpesaPayoutType,
        mpesaPayoutNumber: mpesaPayoutNumber.trim() || undefined,
        agreementSigned: true,
        agreementSignedName: agreementSignedName.trim(),
      });

      if (saved.token) {
        await upgradeSession(saved.token);
      }
      await queryClient.invalidateQueries({ queryKey: ['myOrganizerProfile'] });
      showToast({
        variant: 'success',
        title: 'Organizer Profile Activated!',
        message: `Welcome to EventPulse Studio, ${saved.organizationName}.`,
      });
      navigate('/organizer');
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Onboarding Failed',
        message: err instanceof ApiError ? err.message : 'Unable to save organizer profile.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4.5rem)] bg-[#F8FAFC] px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl space-y-8">
        {/* 2-Step Horizontal Stepper */}
        <div className="flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-bold transition-all ${
              step === 1
                ? 'border-[#1041F0] bg-[#1041F0] text-white shadow-sm'
                : 'border-emerald-300 bg-emerald-50 text-[#065F46]'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 font-mono text-[11px]">
              {step > 1 ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : '1'}
            </span>
            Your organization
          </button>

          <div className="h-0.5 w-10 bg-[#CBD5E1]" />

          <button
            type="button"
            disabled={step === 1}
            className={`flex items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-bold transition-all ${
              step === 2
                ? 'border-[#1041F0] bg-[#1041F0] text-white shadow-sm'
                : 'border-[#E2E8F0] bg-white text-[#94A3B8]'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-black/10 font-mono text-[11px]">
              2
            </span>
            Sign the agreement
          </button>
        </div>

        {/* Hero Header */}
        <div className="space-y-2 text-center">
          <span className="inline-block font-mono text-xs font-bold tracking-[0.2em] text-amber-600 uppercase">
            BECOME AN ORGANIZER
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#0B1536] sm:text-4xl">
            Set up your{' '}
            <span className="bg-gradient-to-r from-[#1041F0] via-[#6366F1] to-[#EC4899] bg-clip-text text-transparent">
              organizer profile
            </span>
          </h1>
          <p className="mx-auto max-w-xl text-sm text-[#475569]">
            Takes under 2 minutes. You&apos;ll be able to create events, sell tickets, and get paid via M-Pesa — all from your phone.
          </p>
        </div>

        {/* Step 1: Your organization */}
        {step === 1 ? (
          <form
            onSubmit={handleAdvanceToAgreement}
            className="space-y-6 rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8"
          >
            <div>
              <span className="mb-2.5 block font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                I&apos;M SELLING AS
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSellerType('INDIVIDUAL')}
                  className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                    sellerType === 'INDIVIDUAL'
                      ? 'border-[#1041F0] bg-[#1041F0]/5 ring-2 ring-[#1041F0]/25'
                      : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1041F0]/10 text-[#1041F0]">
                    <User className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">Individual</p>
                    <p className="mt-0.5 text-xs text-[#475569]">Solo artist, DJ, promoter</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSellerType('BUSINESS')}
                  className={`flex items-start gap-3.5 rounded-2xl border p-4 text-left transition-all ${
                    sellerType === 'BUSINESS'
                      ? 'border-[#1041F0] bg-[#1041F0]/5 ring-2 ring-[#1041F0]/25'
                      : 'border-[#E2E8F0] bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1041F0]/10 text-[#1041F0]">
                    <Building2 className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0F172A]">Business</p>
                    <p className="mt-0.5 text-xs text-[#475569]">Company, venue, agency</p>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                ORGANIZATION NAME *
              </label>
              <input
                type="text"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder="e.g. Sauti Sol, Blankets & Wine Africa"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
              />
            </div>

            {/* Square Logo Upload */}
            <div>
              <span className="mb-1.5 block font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                LOGO OR PHOTO
              </span>
              {logoUrl ? (
                <div className="flex items-center gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                  <img
                    src={logoUrl}
                    alt="Organization logo preview"
                    className="h-20 w-20 rounded-2xl border border-[#E2E8F0] bg-white object-cover"
                  />
                  <div className="flex flex-wrap gap-2">
                    <label className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-slate-50">
                      Replace Logo
                      <input type="file" accept="image/png,image/jpeg" onChange={handleLogoUpload} className="hidden" />
                    </label>
                    <button
                      type="button"
                      onClick={() => setLogoUrl('')}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-[#FFF1F2] px-3 py-2 text-xs font-semibold text-[#E11D48]"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-6 text-center transition-colors hover:border-[#1041F0] hover:bg-blue-50/30">
                  <Upload className="h-6 w-6 text-[#1041F0]" strokeWidth={1.75} />
                  <p className="mt-2 text-xs font-semibold text-[#0F172A]">Click to upload square logo</p>
                  <p className="mt-0.5 text-[11px] text-[#94A3B8]">JPG or PNG, max 2MB. Square works best.</p>
                  <input type="file" accept="image/png,image/jpeg" onChange={handleLogoUpload} className="hidden" />
                </label>
              )}
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                SHORT BIO
              </label>
              <textarea
                rows={3}
                value={shortBio}
                onChange={(e) => setShortBio(e.target.value)}
                placeholder="What do you do? What should buyers know about you?"
                className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                  LOCATION *
                </label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
                    strokeWidth={1.75}
                  />
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City, Country"
                    className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2.5 pr-4 pl-10 text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                  COUNTRY
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                >
                  {COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* M-Pesa Payout Setup */}
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[#10B981]" strokeWidth={1.75} />
                <span className="font-mono text-[11px] font-bold tracking-wider text-[#065F46] uppercase">
                  M-PESA PAYOUT METHOD
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <select
                  value={mpesaPayoutType}
                  onChange={(e) => setMpesaPayoutType(e.target.value as MpesaPayoutType)}
                  className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0F172A] outline-none focus:border-[#1041F0]"
                >
                  <option value="PHONE">M-Pesa Phone / Send Money</option>
                  <option value="TILL">Buy Goods Till</option>
                  <option value="PAYBILL">Paybill</option>
                </select>
                <input
                  type="text"
                  value={mpesaPayoutNumber}
                  onChange={(e) => setMpesaPayoutNumber(e.target.value)}
                  placeholder={
                    mpesaPayoutType === 'PHONE'
                      ? 'e.g. 0712 345 678'
                      : mpesaPayoutType === 'TILL'
                        ? 'Till Number'
                        : 'Paybill Number'
                  }
                  className="rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 font-mono text-xs text-[#0F172A] outline-none focus:border-[#1041F0]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0B32C4]"
            >
              Continue to Agreement
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </form>
        ) : (
          /* Step 2: Sign the agreement */
          <form
            onSubmit={handleCompleteOnboarding}
            className="space-y-6 rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-sm sm:p-8"
          >
            {/* Live Summary Card */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="flex items-center gap-3.5">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={organizationName}
                    className="h-14 w-14 rounded-xl border border-[#E2E8F0] object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#1041F0] text-lg font-bold text-white">
                    {organizationName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-[#0F172A]">{organizationName}</h2>
                    <span className="rounded bg-[#1041F0]/10 px-2 py-0.5 font-mono text-[10px] font-bold text-[#1041F0]">
                      {sellerType}
                    </span>
                  </div>
                  <p className="text-xs text-[#475569]">
                    {location}, {country}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 font-mono text-xs font-semibold text-[#065F46]">
                M-Pesa ({mpesaPayoutType}) {mpesaPayoutNumber || 'Configured'}
              </div>
            </div>

            {/* Scrollable Merchant Agreement */}
            <div>
              <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-[#0F172A]">
                <ShieldCheck className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                EventPulse Organizer Merchant &amp; M-Pesa Settlement Agreement
              </h3>
              <div className="h-48 space-y-3 overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-xs leading-relaxed text-[#475569]">
                <p>
                  <strong>1. Ticket Authenticity &amp; QR Gate Validation:</strong> Organizers agree that every ticket issued
                  through EventPulse carries a unique cryptographic QR &amp; Code-128 barcode verified via{' '}
                  <code>/verify/:referenceCode</code> and must be honored at the event gate.
                </p>
                <p>
                  <strong>2. Instant M-Pesa Settlement Terms:</strong> Ticket proceeds in Kenyan Shillings (KES) are
                  settled to your designated M-Pesa Phone, Buy Goods Till, or Paybill number after event verification,
                  subject to applicable platform fees.
                </p>
                <p>
                  <strong>3. Event Cancellation &amp; Refund Obligations:</strong> If an event is cancelled or rescheduled,
                  the Organizer is responsible for notifying ticket holders via EventPulse Announcements and authorizing
                  full KES refunds to affected buyers.
                </p>
                <p>
                  <strong>4. Concurrency &amp; Anti-Scalping Compliance:</strong> Seat holds and redemptions are
                  governed by EventPulse&apos;s atomic Redis locks and optimistic concurrency controls to prevent
                  double-booking.
                </p>
              </div>
            </div>

            {/* Digital Signature */}
            <div className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-5">
              <label className="flex cursor-pointer items-start gap-2.5 text-xs font-semibold text-[#0F172A]">
                <input
                  type="checkbox"
                  checked={agreementSigned}
                  onChange={(e) => setAgreementSigned(e.target.checked)}
                  className="mt-0.5 accent-[#1041F0]"
                />
                <span>
                  I have read and accept the EventPulse Organizer Merchant &amp; M-Pesa Settlement Agreement.
                </span>
              </label>

              <div>
                <label className="mb-1 block font-mono text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">
                  TYPED FULL LEGAL NAME (DIGITAL SIGNATURE) *
                </label>
                <input
                  type="text"
                  required
                  value={agreementSignedName}
                  onChange={(e) => setAgreementSignedName(e.target.value)}
                  placeholder="Type your full legal name"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1041F0]"
                />
              </div>

              {agreementSignedName.trim() ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-[#CBD5E1] bg-white px-4 py-3">
                  <span className="font-serif text-xl italic text-[#0B1536]">{agreementSignedName}</span>
                  <span className="font-mono text-[11px] text-[#475569]">
                    Signed {new Date().toLocaleDateString('en-KE', { dateStyle: 'medium' })}
                  </span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-sm font-semibold text-[#0F172A] hover:bg-[#F6F8FC]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
                Back
              </button>

              <button
                type="submit"
                disabled={isSubmitting || !agreementSigned || !agreementSignedName.trim()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#0B32C4] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                )}
                Complete Setup &amp; Launch Studio
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
