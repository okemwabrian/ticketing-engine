import { useMemo } from 'react';
import { Check, Lock } from 'lucide-react';
import { formatCurrency } from '../lib/formatters';
import type { SeatItem } from '../types/api';

interface SeatGridProps {
  seats: SeatItem[];
  selectedSeatIds: Set<string>;
  onToggleSeat: (seat: SeatItem) => void;
  disabled?: boolean;
}

export function SeatGrid({ seats, selectedSeatIds, onToggleSeat, disabled = false }: SeatGridProps) {
  const groupedBySection = useMemo(() => {
    const sections = new Map<string, Map<string, SeatItem[]>>();

    for (const seat of seats) {
      const sectionName = (seat.section || seat.seatType || 'STANDARD').toUpperCase();
      const rowName = (seat.rowLabel || 'ROW').toUpperCase();

      if (!sections.has(sectionName)) {
        sections.set(sectionName, new Map<string, SeatItem[]>());
      }
      const rows = sections.get(sectionName)!;
      if (!rows.has(rowName)) {
        rows.set(rowName, []);
      }
      rows.get(rowName)!.push(seat);
    }

    for (const rows of sections.values()) {
      for (const rowSeats of rows.values()) {
        rowSeats.sort((a, b) =>
          String(a.seatNumber).localeCompare(String(b.seatNumber), undefined, { numeric: true }),
        );
      }
    }

    return Array.from(sections.entries());
  }, [seats]);

  const counts = useMemo(() => {
    return seats.reduce(
      (acc, seat) => {
        if (seat.status === 'AVAILABLE') acc.available += 1;
        else if (seat.status === 'HELD') acc.held += 1;
        else acc.booked += 1;
        return acc;
      },
      { available: 0, held: 0, booked: 0 },
    );
  }, [seats]);

  if (seats.length === 0) {
    return (
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center shadow-xs">
        <p className="text-sm font-semibold text-[#0F172A]">No seats have been configured for this event yet.</p>
        <p className="mt-1 text-xs text-[#475569]">
          Organizers can generate seat inventory in the Organizer Studio.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Stage Indicator */}
      <div className="rounded-2xl bg-[#0B1536] py-4 text-center shadow-sm">
        <div className="mx-auto h-1 w-48 rounded-full bg-[#1041F0]" />
        <p className="mt-2 font-mono text-xs font-semibold tracking-[0.25em] text-blue-200 uppercase">
          Main Stage / Arena Front
        </p>
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs shadow-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-[#10B981] bg-emerald-50" />
            <span className="text-[#475569]">
              Available <span className="font-mono font-semibold text-[#10B981]">({counts.available})</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-[#1041F0] bg-[#1041F0]" />
            <span className="text-[#475569]">
              Selected <span className="font-mono font-semibold text-[#1041F0]">({selectedSeatIds.size})</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 animate-pulse rounded border border-[#F59E0B] bg-amber-50" />
            <span className="text-[#475569]">
              Held (Redis Lock) <span className="font-mono font-semibold text-[#F59E0B]">({counts.held})</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-[#CBD5E1] bg-slate-200" />
            <span className="text-[#475569]">
              Booked <span className="font-mono font-semibold text-[#64748B]">({counts.booked})</span>
            </span>
          </div>
        </div>
        <span className="font-mono text-[11px] text-[#94A3B8]">Total: {seats.length}</span>
      </div>

      {/* Sections & Rows */}
      <div className="space-y-5">
        {groupedBySection.map(([sectionName, rowsMap]) => (
          <div key={sectionName} className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
              <div className="flex items-center gap-2.5">
                <span
                  className={`rounded-md border px-2.5 py-0.5 font-mono text-xs font-bold ${
                    sectionName === 'VIP'
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : sectionName === 'EARLY_BIRD'
                        ? 'border-cyan-300 bg-cyan-50 text-cyan-800'
                        : 'border-blue-200 bg-blue-50 text-[#1041F0]'
                  }`}
                >
                  {sectionName}
                </span>
                <span className="text-xs text-[#475569]">Section</span>
              </div>
              <span className="font-mono text-xs text-[#94A3B8]">{rowsMap.size} row(s)</span>
            </div>

            <div className="space-y-3">
              {Array.from(rowsMap.entries()).map(([rowLabel, rowSeats]) => (
                <div key={rowLabel} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="w-16 shrink-0 font-mono text-xs font-semibold text-[#475569]">
                    ROW {rowLabel}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {rowSeats.map((seat) => {
                      const seatKey = String(seat.id);
                      const isSelected = selectedSeatIds.has(seatKey);
                      const isAvailable = seat.status === 'AVAILABLE';
                      const isHeld = seat.status === 'HELD';
                      const isBooked = seat.status === 'BOOKED';

                      const buttonClass = isSelected
                        ? 'border-[#1041F0] bg-[#1041F0] text-white shadow-md shadow-[#1041F0]/25 -translate-y-0.5'
                        : isAvailable
                          ? 'border-[#10B981]/60 bg-emerald-50/70 text-[#065F46] hover:border-[#10B981] hover:bg-emerald-100/70 hover:-translate-y-0.5 cursor-pointer'
                          : isHeld
                            ? 'border-[#F59E0B]/70 bg-amber-50 text-amber-800 cursor-not-allowed animate-pulse'
                            : 'border-[#CBD5E1] bg-slate-100 text-[#64748B] cursor-not-allowed opacity-80';

                      return (
                        <button
                          key={seatKey}
                          type="button"
                          disabled={disabled || !isAvailable}
                          onClick={() => onToggleSeat(seat)}
                          title={`${seat.rowLabel ? `${seat.rowLabel}-` : ''}${seat.seatNumber} • ${formatCurrency(seat.price)} • ${seat.status}`}
                          className={`flex min-w-[78px] flex-col items-center justify-center rounded-xl border px-2.5 py-2 transition-all ${buttonClass}`}
                        >
                          <div className="flex items-center gap-1 font-mono text-xs font-bold">
                            {isSelected ? <Check className="h-3 w-3" strokeWidth={2} /> : null}
                            {isHeld || isBooked ? <Lock className="h-3 w-3 opacity-80" strokeWidth={1.75} /> : null}
                            <span>
                              {seat.rowLabel ? `${seat.rowLabel}-` : ''}
                              {seat.seatNumber}
                            </span>
                          </div>
                          <span className="mt-0.5 font-mono text-[10px] opacity-85">
                            {isBooked ? 'BOOKED' : isHeld ? 'HELD' : formatCurrency(seat.price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
