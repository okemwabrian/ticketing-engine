import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  Loader2,
  MapPin,
  Megaphone,
  Printer,
  ShieldCheck,
  Tag,
  Ticket,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { AlertBanner } from '../components/AlertBanner';
import { EventPulseLogo } from '../components/EventPulseLogo';
import { TicketBarcode } from '../components/TicketBarcode';
import { ApiError } from '../lib/axios';
import { formatCurrency, formatEventDate } from '../lib/formatters';
import { bookingService } from '../services/bookingService';

export function VerifyReceiptPage() {
  const { referenceCode } = useParams<{ referenceCode: string }>();

  const {
    data: booking,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['verifyBooking', referenceCode],
    queryFn: () => bookingService.verifyBooking(referenceCode!),
    enabled: Boolean(referenceCode),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-sm text-[#475569] shadow-sm">
          <Loader2 className="h-4 w-4 animate-spin text-[#1041F0]" strokeWidth={1.75} />
          Verifying ticket authenticity...
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-12">
        <AlertBanner
          variant="error"
          title="Ticket Verification Failed"
          message={
            error instanceof ApiError
              ? error.message
              : `No confirmed ticket was found for reference ${referenceCode}.`
          }
        />
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#1041F0]">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to Events
        </Link>
      </div>
    );
  }

  const ref = booking.referenceCode || referenceCode || `EP-${booking.bookingId}`;
  const ticketCode = booking.ticketCode || `EVT-QR-${booking.bookingId}`;
  const verifyUrl = `${window.location.origin}/verify/${encodeURIComponent(ref)}`;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <div className="no-print flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475569] hover:text-[#1041F0]">
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Back to EventPulse
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B32C4]"
        >
          <Printer className="h-4 w-4" strokeWidth={1.75} />
          Download Official Receipt
        </button>
      </div>

      {/* Verified Authentic Ticket Banner */}
      <div className="flex items-center gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 shadow-xs">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#10B981] text-white">
          <ShieldCheck className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <div>
          <p className="font-mono text-xs font-bold tracking-wider text-[#065F46] uppercase">
            VERIFIED AUTHENTIC TICKET
          </p>
          <p className="text-xs text-emerald-800">
            Reference <span className="font-mono font-bold">{ref}</span> is confirmed and valid for entry.
          </p>
        </div>
      </div>

      {/* Official Receipt Card */}
      <div className="print-receipt-card overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
          <EventPulseLogo variant="dark" size="sm" />
          <span className="font-mono text-[11px] font-bold tracking-wider text-[#0B1536] uppercase">
            OFFICIAL E-TICKET &amp; TAX RECEIPT
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-12">
          <div className="space-y-4 sm:col-span-8">
            <div>
              <span className="rounded bg-[#1041F0]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#1041F0]">
                REF #{ref}
              </span>
              <h1 className="mt-2 text-2xl font-bold text-[#0F172A]">{booking.eventTitle}</h1>
            </div>

            <div className="grid grid-cols-1 gap-2 text-xs text-[#475569] sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                <span>{formatEventDate(booking.eventDate)}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                <span>
                  {booking.venueName}
                  {booking.venueCity ? `, ${booking.venueCity}` : ''}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-3.5">
              <p className="text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">Ticket Holder</p>
              <p className="mt-0.5 text-sm font-bold text-[#0F172A]">{booking.attendeeName}</p>
              <p className="font-mono text-xs text-[#475569]">{booking.attendeeEmail}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {booking.seats.map((s, idx) => (
                <span
                  key={`${s.seatId ?? idx}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#1041F0]/25 bg-[#1041F0]/5 px-2.5 py-1 font-mono text-xs font-semibold text-[#1041F0]"
                >
                  <Ticket className="h-3.5 w-3.5" strokeWidth={1.75} />
                  {s.rowLabel ? `${s.rowLabel}-` : ''}
                  {s.seatNumber} ({s.seatType || 'SEAT'})
                </span>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F6F8FC] p-4 sm:col-span-4">
            <div className="rounded-xl bg-white p-3 shadow-xs">
              <QRCodeSVG value={verifyUrl} size={132} level="M" fgColor="#0B1536" />
            </div>
            <span className="mt-2 font-mono text-[10px] font-semibold text-[#475569]">{ref}</span>
          </div>
        </div>

        <div className="space-y-4 border-t border-dashed border-[#E2E8F0] p-6">
          <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8FC] text-[#475569]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Section</th>
                  <th className="px-4 py-2.5 font-semibold">Seat #</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Unit Price (KES)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {booking.seats.map((seat, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-2.5 text-[#475569]">{seat.seatType || 'STANDARD'}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold text-[#0F172A]">
                      {seat.rowLabel ? `${seat.rowLabel}-` : ''}
                      {seat.seatNumber}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatCurrency(seat.price)}</td>
                  </tr>
                ))}
                {booking.discountAmount > 0 ? (
                  <tr className="bg-emerald-50/50 text-[#065F46]">
                    <td colSpan={2} className="px-4 py-2 font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <Tag className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Promo Discount ({booking.discountCode})
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right font-mono font-bold">
                      - {formatCurrency(booking.discountAmount)}
                    </td>
                  </tr>
                ) : null}
              </tbody>
              <tfoot className="bg-[#F6F8FC]">
                <tr>
                  <td colSpan={2} className="px-4 py-3 text-sm font-bold text-[#0F172A]">
                    TOTAL PAID ({booking.currency || 'KES'})
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-base font-bold text-[#1041F0]">
                    {formatCurrency(booking.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <TicketBarcode value={ticketCode} />
          </div>
        </div>
      </div>

      {/* Organizer Announcements */}
      {booking.announcements && booking.announcements.length > 0 ? (
        <div className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Megaphone className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
            Event Announcements
          </h2>
          <div className="space-y-2.5">
            {booking.announcements.map((ann) => (
              <div key={ann.id} className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0F172A]">{ann.title}</p>
                  <span className="rounded bg-[#1041F0]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#1041F0]">
                    {ann.targetSection}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#475569]">{ann.message}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
