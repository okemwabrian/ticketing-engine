import { useRef } from 'react';
import { Calendar, CheckCircle2, Download, MapPin, Printer, Ticket, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { formatCurrency, formatEventDate } from '../lib/formatters';
import type { BookingItem } from '../types/api';
import { EventPulseLogo } from './EventPulseLogo';

interface TicketReceiptModalProps {
  booking: BookingItem;
  onClose: () => void;
}

export function TicketReceiptModal({ booking, onClose }: TicketReceiptModalProps) {
  const qrContainerRef = useRef<HTMLDivElement>(null);

  const ticketCode = booking.ticketCode || `EVT-QR-${booking.bookingId}`;
  const referenceCode = booking.referenceCode || `EP-2026-${String(booking.bookingId).padStart(5, '0')}`;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadQrPng = () => {
    const svg = qrContainerRef.current?.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = 512;
      canvas.height = 512;
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 24, 24, 464, 464);
      }
      const pngUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.href = pngUrl;
      link.download = `${referenceCode}-qr-ticket.png`;
      link.click();
    };

    img.src = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svgData)))}`;
  };

  return (
    <div
      className="print-only-container fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#0B1536]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Digital Ticket and Official Receipt"
    >
      <div className="print-receipt-card relative my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-[#E2E8F0] bg-white shadow-2xl">
        {/* Top Midnight Navy Header */}
        <div className="flex items-center justify-between bg-[#0B1536] px-6 py-4 text-white">
          <EventPulseLogo variant="light" size="sm" />
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#10B981]/20 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
              CONFIRMED E-TICKET
            </span>
            <button
              type="button"
              onClick={onClose}
              className="no-print rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        {/* Boarding Pass Section */}
        <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-12">
          <div className="space-y-4 sm:col-span-8">
            <div>
              <p className="font-mono text-xs font-semibold tracking-wider text-[#1041F0] uppercase">
                Reference #{referenceCode}
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#0F172A]">
                {booking.eventTitle || `Event #${booking.eventId ?? '—'}`}
              </h2>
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
              <p className="text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">Ticket Holder</p>
              <p className="mt-0.5 text-sm font-semibold text-[#0F172A]">
                {booking.attendeeName || 'Verified Attendee'}
              </p>
              {booking.attendeeEmail ? (
                <p className="font-mono text-xs text-[#475569]">{booking.attendeeEmail}</p>
              ) : null}
            </div>

            <div>
              <p className="mb-1.5 text-[11px] font-semibold tracking-wider text-[#94A3B8] uppercase">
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

          {/* Scannable QR Code */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F6F8FC] p-4 sm:col-span-4">
            <div ref={qrContainerRef} className="rounded-xl bg-white p-3 shadow-xs">
              <QRCodeSVG value={ticketCode} size={136} level="M" fgColor="#0B1536" bgColor="#FFFFFF" />
            </div>
            <p className="mt-2.5 text-center font-mono text-[10px] font-semibold break-all text-[#475569]">
              {ticketCode}
            </p>
            <p className="mt-1 text-center text-[10px] text-[#94A3B8]">Scan at venue gate</p>
          </div>
        </div>

        {/* Perforation Divider */}
        <div className="relative flex items-center px-6">
          <div className="h-5 w-5 -ml-8.5 rounded-full border border-[#E2E8F0] bg-[#F6F8FC]" />
          <div className="flex-1 border-t-2 border-dashed border-[#E2E8F0]" />
          <div className="h-5 w-5 -mr-8.5 rounded-full border border-[#E2E8F0] bg-[#F6F8FC]" />
        </div>

        {/* Official Order Receipt */}
        <div className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0F172A]">Official Order Receipt</h3>
              <p className="font-mono text-xs text-[#475569]">
                Receipt #{referenceCode} • Issued {formatEventDate(booking.confirmedAt)}
              </p>
            </div>
            <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#10B981]">
              CONFIRMED (SANDBOX)
            </span>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#E2E8F0]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F6F8FC] text-[#475569]">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Seat</th>
                  <th className="px-4 py-2.5 font-semibold">Tier</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {booking.seats.map((seat, idx) => (
                  <tr key={`receipt-${seat.seatId ?? idx}`} className="text-[#0F172A]">
                    <td className="px-4 py-2.5 font-mono font-semibold">
                      {seat.rowLabel ? `${seat.rowLabel}-` : ''}
                      {seat.seatNumber}
                    </td>
                    <td className="px-4 py-2.5 text-[#475569]">{seat.seatType || seat.section || 'STANDARD'}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{formatCurrency(seat.price)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#F6F8FC]">
                <tr>
                  <td colSpan={2} className="px-4 py-3 text-sm font-bold text-[#0F172A]">
                    Total Paid ({booking.currency || 'KES'})
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-base font-bold text-[#1041F0]">
                    {formatCurrency(booking.totalAmount)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div className="no-print flex flex-wrap items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownloadQrPng}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-[#F6F8FC]"
            >
              <Download className="h-4 w-4 text-[#1041F0]" strokeWidth={1.75} />
              Download QR PNG
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0B32C4]"
            >
              <Printer className="h-4 w-4" strokeWidth={1.75} />
              Print / Save PDF Receipt
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
