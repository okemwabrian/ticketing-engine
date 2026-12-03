import { useMemo, useState, type FormEvent } from 'react';
import { ChevronDown, HelpCircle, Loader2, Search, Ticket } from 'lucide-react';
import { AlertBanner } from '../components/AlertBanner';
import { TicketReceiptModal } from '../components/TicketReceiptModal';
import { ApiError } from '../lib/axios';
import { bookingService } from '../services/bookingService';
import type { BookingItem } from '../types/api';

interface FaqItem {
  group: 'BUYER' | 'ORGANIZER';
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    group: 'BUYER',
    question: 'How long are my selected seats held before checkout?',
    answer:
      'When you click Reserve Seats, EventPulse acquires an atomic 10-minute Redis distributed lock on your selected seats. A live countdown timer tracks your hold.',
  },
  {
    group: 'BUYER',
    question: 'Why did I see a 409 Conflict — Seat Lock Contention alert?',
    answer:
      'Two buyers attempted to reserve the same seat at the exact same moment. Redis SET NX and JPA @Version optimistic locking guarantee zero double-booking by awarding the seat to the first request.',
  },
  {
    group: 'BUYER',
    question: 'How do I print my receipt or download my QR code?',
    answer:
      'Open My Tickets or recover your ticket below, click View QR & Receipt, and use Print / Save PDF Receipt or Download QR PNG.',
  },
  {
    group: 'ORGANIZER',
    question: 'How do I publish an event and generate seat inventory?',
    answer:
      'Sign in as an Event Organiser, open Organizer Studio, create your venue and event, generate rows of VIP or STANDARD seats, and click Publish.',
  },
  {
    group: 'ORGANIZER',
    question: 'How are customer sales and revenue tracked?',
    answer:
      'The Customers tab in Organizer Studio aggregates all confirmed bookings across your events in real time, showing total buyers, tickets sold, and KES revenue.',
  },
];

export function HelpCenterPage() {
  const [faqQuery, setFaqQuery] = useState('');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const [email, setEmail] = useState('');
  const [referenceCode, setReferenceCode] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [recoverError, setRecoverError] = useState<string | null>(null);
  const [recoveredBooking, setRecoveredBooking] = useState<BookingItem | null>(null);

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return FAQS;
    return FAQS.filter(
      (item) => item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q),
    );
  }, [faqQuery]);

  const handleRecover = async (e: FormEvent) => {
    e.preventDefault();
    setRecoverError(null);
    setIsSearching(true);

    try {
      const booking = await bookingService.recoverTicket(email, referenceCode);
      setRecoveredBooking(booking);
    } catch (err) {
      setRecoverError(
        err instanceof ApiError
          ? err.message
          : 'No confirmed ticket matched that email and booking reference.',
      );
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div>
      {/* Midnight Navy Hero */}
      <section className="bg-[#0B1536] px-4 py-12 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl space-y-5 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1041F0]/30 text-blue-200">
            <HelpCircle className="h-6 w-6" strokeWidth={1.75} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">How can we help?</h1>
          <p className="text-sm text-slate-300">
            Search answers for ticket buyers and event organisers, or recover a confirmed QR ticket below.
          </p>

          <div className="relative mx-auto max-w-xl">
            <Search
              className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#94A3B8]"
              strokeWidth={1.75}
            />
            <input
              type="text"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Search FAQs (e.g. Redis lock, QR code, receipt, publish)..."
              className="w-full rounded-2xl border border-white/15 bg-white py-3.5 pr-4 pl-11 text-sm text-[#0F172A] placeholder-[#94A3B8] shadow-lg outline-none focus:ring-2 focus:ring-[#1041F0]"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Recover Your Tickets Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1041F0]/10 text-[#1041F0]">
                <Ticket className="h-5 w-5" strokeWidth={1.75} />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0F172A]">Recover your tickets</h2>
                <p className="text-xs text-[#475569]">Look up a confirmed QR pass &amp; receipt</p>
              </div>
            </div>

            {recoverError ? (
              <AlertBanner
                variant="error"
                title="Ticket Not Found"
                message={recoverError}
                onDismiss={() => setRecoverError(null)}
                className="mt-4"
              />
            ) : null}

            <form onSubmit={handleRecover} className="mt-5 space-y-4">
              <div>
                <label htmlFor="recover-email" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
                  Buyer Email
                </label>
                <input
                  id="recover-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alice@gmail.com"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 text-sm text-[#0F172A] outline-none focus:border-[#1041F0] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="recover-ref" className="mb-1.5 block text-xs font-semibold text-[#0F172A]">
                  Booking Reference Code
                </label>
                <input
                  id="recover-ref"
                  type="text"
                  required
                  value={referenceCode}
                  onChange={(e) => setReferenceCode(e.target.value.toUpperCase())}
                  placeholder="EP-8F3A12BC"
                  className="w-full rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] px-3.5 py-2.5 font-mono text-sm text-[#0F172A] uppercase outline-none focus:border-[#1041F0] focus:bg-white"
                />
              </div>

              <button
                type="submit"
                disabled={isSearching}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B32C4] disabled:opacity-50"
              >
                {isSearching ? <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} /> : null}
                Find My QR Ticket
              </button>
            </form>
          </div>
        </div>

        {/* Categorized FAQ Accordions */}
        <div className="space-y-4 lg:col-span-7">
          <h2 className="text-lg font-bold text-[#0F172A]">Frequently Asked Questions</h2>

          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#475569]">
              No FAQ entries matched &ldquo;{faqQuery}&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq, idx) => {
                const isOpen = openIndex === idx;
                return (
                  <div
                    key={faq.question}
                    className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                            faq.group === 'BUYER'
                              ? 'bg-emerald-50 text-[#10B981]'
                              : 'bg-blue-50 text-[#1041F0]'
                          }`}
                        >
                          {faq.group === 'BUYER' ? 'BUYERS' : 'ORGANISERS'}
                        </span>
                        <span className="text-sm font-semibold text-[#0F172A]">{faq.question}</span>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#94A3B8] transition-transform ${
                          isOpen ? 'rotate-180 text-[#1041F0]' : ''
                        }`}
                        strokeWidth={1.75}
                      />
                    </button>

                    {isOpen ? (
                      <div className="border-t border-[#E2E8F0] bg-[#F6F8FC] px-5 py-4 text-sm leading-relaxed text-[#475569]">
                        {faq.answer}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {recoveredBooking ? (
        <TicketReceiptModal booking={recoveredBooking} onClose={() => setRecoveredBooking(null)} />
      ) : null}
    </div>
  );
}
