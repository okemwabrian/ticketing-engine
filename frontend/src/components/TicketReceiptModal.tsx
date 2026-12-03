import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Building2, Calendar, CheckCircle2, Download, MapPin, Printer, ShieldCheck, Tag, Ticket, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatCurrency, formatEventDate } from '../lib/formatters';
import { organizerService } from '../services/organizerService';
import type { BookingItem, PublicOrganizerProfile } from '../types/api';
import { EventPulseLogo } from './EventPulseLogo';
import { TicketBarcode } from './TicketBarcode';
import { Tilt3DCard } from './Tilt3DCard';

interface TicketReceiptModalProps {
  booking: BookingItem;
  organizer?: PublicOrganizerProfile | null;
  onClose: () => void;
}

export function TicketReceiptModal({ booking, organizer, onClose }: TicketReceiptModalProps) {
  const qrContainerRef = useRef<HTMLDivElement>(null);

  const { data: fetchedOrganizer } = useQuery({
    queryKey: ['eventOrganizer', booking.eventId],
    queryFn: () => organizerService.getEventOrganizer(booking.eventId!),
    enabled: !organizer && Boolean(booking.eventId),
  });

  const activeOrganizer = organizer ?? fetchedOrganizer;

  const ticketCode = booking.ticketCode || `EVT-QR-${booking.bookingId}`;
  const referenceCode = booking.referenceCode || `EP-2026-${String(booking.bookingId).padStart(5, '0')}`;
  const verifyUrl = `${window.location.origin}/verify/${encodeURIComponent(referenceCode)}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPass = () => {
    const svg = qrContainerRef.current?.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = 600;
      canvas.height = 680;
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#0B1536';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('EVENTPULSE OFFICIAL E-TICKET', 40, 48);
        ctx.fillStyle = '#1041F0';
        ctx.font = 'bold 16px monospace';
        ctx.fillText(`REF: ${referenceCode}`, 40, 76);
        ctx.drawImage(img, 100, 100, 400, 400);
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(booking.eventTitle || `Event #${booking.eventId ?? ''}`, 40, 540);
        ctx.fillStyle = '#475569';
        ctx.font = '14px monospace';
        ctx.fillText(`Holder: ${booking.attendeeName || 'Verified Buyer'}`, 40, 570);
        ctx.fillText(`Total Paid: ${formatCurrency(booking.totalAmount)}`, 40, 598);
        ctx.fillText(`Verify: ${verifyUrl}`, 40, 628);
      }
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `${referenceCode}-eventpulse-pass.png`;
      link.click();
    };

    img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgData)))}`;
  };

  return (
    <div
      className="print-only-container fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B1536]/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Official E-Ticket and Tax Receipt"
    >
      <div className="print-receipt-card relative my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-2xl">
        {/* Official Corporate-Grade Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
          <div className="flex items-center gap-3">
            <EventPulseLogo variant="dark" size="sm" />
            <span className="hidden h-5 w-px bg-[#E2E8F0] sm:inline-block" />
            <span className="font-mono text-[11px] font-bold tracking-wider text-[#0B1536] uppercase">
              OFFICIAL E-TICKET &amp; TAX RECEIPT
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[10px] font-bold text-[#10B981]">
              <ShieldCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
              AUTHENTIC
            </span>
            <button
              type="button"
              onClick={onClose}
              className="no-print rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-200/60 hover:text-slate-700"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* 3D Holographic E-Ticket Boarding Pass */}
        <div className="p-6 pb-2">
          <Tilt3DCard
            maxTilt={5}
            className="rounded-2xl border border-[#E2E8F0] bg-gradient-to-br from-white via-[#F8FAFC] to-blue-50/40 p-5 shadow-md"
          >
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-12">
          <div className="space-y-4 sm:col-span-8">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-[#1041F0]/10 px-2 py-0.5 font-mono text-xs font-bold text-[#1041F0]">
                  REF #{referenceCode}
                </span>
                <span className="font-mono text-[11px] text-[#94A3B8]">
                  Issued {formatEventDate(booking.confirmedAt)}
                </span>
              </div>
              <h2 className="mt-2 text-xl font-bold text-[#0F172A]">
                {booking.eventTitle || `Event #${booking.eventId ?? '—'}`}
              </h2>
              {activeOrganizer ? (
                <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-xs">
                  {activeOrganizer.logoUrl ? (
                    <img
                      src={activeOrganizer.logoUrl}
                      alt={activeOrganizer.organizationName}
                      className="h-5 w-5 rounded object-cover"
                    />
                  ) : (
                    <Building2 className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
                  )}
                  <span className="font-semibold text-[#0F172A]">
                    Hosted by {activeOrganizer.organizationName}
                  </span>
                  {activeOrganizer.verified ? (
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" strokeWidth={2} />
                  ) : null}
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-2.5 text-xs text-[#475569] sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0 text-[#1041F0]" strokeWidth={1.75} />
                <span>{formatEventDate(booking.eventDate)}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-[#1041F0]" strokeWidth={1.75} />
                <span>
                  {booking.venueName || 'Venue Confirmed'}
                  {booking.venueCity ? `, ${booking.venueCity}` : ''}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-3.5">
              <p className="text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">Ticket Holder</p>
              <p className="mt-0.5 text-sm font-bold text-[#0F172A]">
                {booking.attendeeName || 'Verified Attendee'}
              </p>
              {booking.attendeeEmail ? (
                <p className="font-mono text-xs text-[#475569]">{booking.attendeeEmail}</p>
              ) : null}
            </div>

            <div>
              <p className="mb-1.5 text-[10px] font-semibold tracking-wider text-[#94A3B8] uppercase">
                Assigned Seats
              </p>
              <div className="flex flex-wrap gap-2">
                {booking.seats.map((seat, idx) => (
                  <span
                    key={`${seat.seatId ?? idx}-${seat.seatNumber}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#1041F0]/25 bg-[#1041F0]/5 px-2.5 py-1 font-mono text-xs font-semibold text-[#1041F0]"
                  >
                    <Ticket className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {seat.rowLabel ? `${seat.rowLabel}-` : ''}
                    {seat.seatNumber} ({seat.seatType || seat.section || 'SEAT'})
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Scannable QR Code linking to /verify/:referenceCode */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F6F8FC] p-4 sm:col-span-4">
            <div ref={qrContainerRef} className="rounded-xl bg-white p-3 shadow-xs">
              <QRCodeSVG value={verifyUrl} size={136} level="M" fgColor="#0B1536" bgColor="#FFFFFF" />
            </div>
            <p className="mt-2.5 text-center font-mono text-[10px] font-semibold text-[#0F172A]">
              {referenceCode}
            </p>
            <p className="mt-0.5 text-center text-[10px] text-[#94A3B8]">Scan to verify authenticity</p>
          </div>
            </div>
          </Tilt3DCard>
        </div>

        {/* Perforation Divider */}
        <div className="relative flex items-center px-6">
          <div className="-ml-8.5 h-5 w-5 rounded-full border border-[#E2E8F0] bg-[#F6F8FC]" />
          <div className="flex-1 border-t-2 border-dashed border-[#E2E8F0]" />
          <div className="-mr-8.5 h-5 w-5 rounded-full border border-[#E2E8F0] bg-[#F6F8FC]" />
        </div>

        {/* Itemized Tax Receipt + 1D Barcode */}
        <div className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#0F172A]">Itemized Tax &amp; Order Receipt</h3>
            <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#10B981]">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              PAID (KES)
            </span>
          </div>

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
                  <tr key={`receipt-${seat.seatId ?? idx}`} className="text-[#0F172A]">
                    <td className="px-4 py-2.5 text-[#475569]">{seat.seatType || seat.section || 'STANDARD'}</td>
                    <td className="px-4 py-2.5 font-mono font-semibold">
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

          {/* 1D Code-128 Barcode */}
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3">
            <TicketBarcode value={ticketCode} />
          </div>

          <div className="no-print flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadPass}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F6F8FC]"
            >
              <Download className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
              Download QR &amp; Barcode Pass
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0B32C4]"
            >
              <Printer className="h-4 w-4" strokeWidth={1.75} />
              Download Official Receipt (PDF/Print)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
