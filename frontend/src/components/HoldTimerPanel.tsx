import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Loader2, Trash2 } from 'lucide-react';
import { formatCountdown, formatCurrency } from '../lib/formatters';
import type { BookingItem } from '../types/api';

interface HoldTimerPanelProps {
  booking: BookingItem;
  idempotencyKey: string;
  isConfirming: boolean;
  isReleasing: boolean;
  onConfirm: () => void;
  onRelease: () => void;
  onExpired: () => void;
}

export function HoldTimerPanel({
  booking,
  idempotencyKey,
  isConfirming,
  isReleasing,
  onConfirm,
  onRelease,
  onExpired,
}: HoldTimerPanelProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(() => {
    if (!booking.expiresAt) return 600;
    return Math.max(0, Math.floor((new Date(booking.expiresAt).getTime() - Date.now()) / 1000));
  });

  useEffect(() => {
    if (!booking.expiresAt) return;

    const updateRemaining = () => {
      const remaining = Math.max(0, Math.floor((new Date(booking.expiresAt!).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        onExpired();
      }
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [booking.expiresAt, onExpired]);

  const isCritical = secondsLeft <= 60;

  return (
    <div className="space-y-4 rounded-2xl border border-[#F59E0B]/60 bg-white p-5 shadow-md">
      <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-800">
            <Clock className="h-3 w-3" strokeWidth={1.75} />
            HOLD ACTIVE • #{booking.bookingId}
          </span>
          <h3 className="mt-1.5 text-sm font-bold text-[#0F172A]">Redis Seat Lock Acquired</h3>
        </div>

        <div
          className={`rounded-xl border px-3 py-2 text-right font-mono ${
            isCritical
              ? 'border-[#E11D48]/50 bg-[#FFF1F2] text-[#E11D48]'
              : 'border-amber-300 bg-amber-50 text-amber-800'
          }`}
        >
          <p className="text-[10px] uppercase tracking-wider opacity-80">Expires In</p>
          <p className="text-xl font-bold leading-none">{formatCountdown(secondsLeft)}</p>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between text-[#475569]">
          <span>Locked Seats</span>
          <span className="font-mono font-semibold text-[#0F172A]">
            {booking.seats.map((s) => `${s.rowLabel ? `${s.rowLabel}-` : ''}${s.seatNumber}`).join(', ') || 'Selected'}
          </span>
        </div>
        <div className="flex items-center justify-between text-[#475569]">
          <span>Total Amount</span>
          <span className="font-mono text-sm font-bold text-[#1041F0]">{formatCurrency(booking.totalAmount)}</span>
        </div>
        <div className="rounded-lg border border-[#E2E8F0] bg-[#F6F8FC] p-2.5">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">Idempotency-Key</p>
          <p className="mt-0.5 break-all font-mono text-[11px] text-[#0F172A]">{idempotencyKey}</p>
        </div>
        <div className="rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-2 text-[11px] text-[#1041F0]">
          Instant Sandbox Confirmation — Payment Gateway Stubbed
        </div>
      </div>

      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          disabled={isConfirming || isReleasing || secondsLeft <= 0}
          onClick={onConfirm}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1041F0] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#0B32C4] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isConfirming ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
          ) : (
            <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
          )}
          {isConfirming ? 'Issuing QR Ticket...' : 'Confirm & Issue QR Ticket'}
        </button>

        <button
          type="button"
          disabled={isConfirming || isReleasing}
          onClick={onRelease}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#475569] transition-colors hover:border-rose-300 hover:bg-[#FFF1F2] hover:text-[#E11D48] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isReleasing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} />
          ) : (
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
          )}
          Release Hold
        </button>
      </div>
    </div>
  );
}
