import { useMemo, useState } from 'react';
import { Box, Check, LayoutGrid, Lock } from 'lucide-react';
import { formatCurrency } from '../lib/formatters';
import type { SeatItem } from '../types/api';

interface SeatGridProps {
  seats: SeatItem[];
  selectedSeatIds: Set<string>;
  onToggleSeat: (seat: SeatItem) => void;
  activeTierFilter?: string;
  disabled?: boolean;
}

const TIER_ORDER = ['VVIP', 'VIP', 'STANDARD', 'EARLY_BIRD', 'AT_GATE'];

export function SeatGrid({
  seats,
  selectedSeatIds,
  onToggleSeat,
  activeTierFilter = 'ALL',
  disabled = false,
}: SeatGridProps) {
  const [is3DView, setIs3DView] = useState(true);
  const [tiltAngle, setTiltAngle] = useState(22);

  const filteredSeats = useMemo(() => {
    if (activeTierFilter === 'ALL') return seats;
    return seats.filter((s) => {
      const raw = (s.section || s.seatType || 'STANDARD').toUpperCase();
      const normalized = raw === 'REGULAR' ? 'STANDARD' : raw;
      return normalized === activeTierFilter;
    });
  }, [seats, activeTierFilter]);

  const groupedBySection = useMemo(() => {
    const sections = new Map<string, Map<string, SeatItem[]>>();

    for (const seat of filteredSeats) {
      const raw = (seat.section || seat.seatType || 'STANDARD').toUpperCase();
      const sectionName = raw === 'REGULAR' ? 'STANDARD' : raw;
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

    return Array.from(sections.entries()).sort(([a], [b]) => {
      const ia = TIER_ORDER.indexOf(a);
      const ib = TIER_ORDER.indexOf(b);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }, [filteredSeats]);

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
      {/* View Mode & Tilt Controls */}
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
              Held <span className="font-mono font-semibold text-[#F59E0B]">({counts.held})</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3.5 w-3.5 rounded border border-red-700 bg-red-600" />
            <span className="text-[#475569]">
              Booked <span className="font-mono font-semibold text-red-600">({counts.booked})</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {is3DView ? (
            <label className="hidden items-center gap-2 font-mono text-[11px] text-[#475569] sm:flex">
              Tilt {tiltAngle}°
              <input
                type="range"
                min={10}
                max={34}
                value={tiltAngle}
                onChange={(e) => setTiltAngle(Number(e.target.value))}
                className="w-20 accent-[#1041F0]"
              />
            </label>
          ) : null}

          <div className="inline-flex rounded-xl border border-[#E2E8F0] bg-[#F6F8FC] p-0.5">
            <button
              type="button"
              onClick={() => setIs3DView(true)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                is3DView ? 'bg-[#1041F0] text-white shadow-2xs' : 'text-[#475569]'
              }`}
            >
              <Box className="h-3.5 w-3.5" strokeWidth={1.75} />
              3D Arena
            </button>
            <button
              type="button"
              onClick={() => setIs3DView(false)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                !is3DView ? 'bg-[#1041F0] text-white shadow-2xs' : 'text-[#475569]'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
              Flat Grid
            </button>
          </div>
        </div>
      </div>

      {/* 3D Auditorium Container */}
      <div
        className="space-y-5 transition-transform duration-300"
        style={
          is3DView
            ? {
                transform: `perspective(1200px) rotateX(${tiltAngle}deg)`,
                transformStyle: 'preserve-3d',
                transformOrigin: 'top center',
              }
            : undefined
        }
      >
        {/* Glowing Cobalt/Cyan Curved Stage */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#0B1536] to-[#132357] px-6 py-5 text-center shadow-xl">
          <div className="mx-auto h-3 w-4/5 rounded-[100%] bg-gradient-to-r from-[#1041F0]/40 via-[#38BDF8] to-[#1041F0]/40 shadow-[0_8px_28px_rgba(56,189,248,0.65)]" />
          <p className="mt-3 font-mono text-xs font-bold tracking-[0.28em] text-blue-200 uppercase">
            Main Stage / Arena Front
          </p>
        </div>

        {/* Tiered Seating Decks */}
        {groupedBySection.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#475569]">
            No seats in the <span className="font-mono font-bold">{activeTierFilter}</span> tier.
          </div>
        ) : (
          groupedBySection.map(([sectionName, rowsMap], tierIdx) => (
            <div
              key={sectionName}
              style={is3DView ? { transform: `translateZ(${Math.max(0, 20 - tierIdx * 4)}px)` } : undefined}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-md"
            >
              <div className="mb-4 flex items-center justify-between border-b border-[#E2E8F0] pb-3">
                <div className="flex items-center gap-2.5">
                  <span
                    className={`rounded-md border px-2.5 py-0.5 font-mono text-xs font-bold ${
                      sectionName === 'VVIP'
                        ? 'border-purple-300 bg-purple-50 text-purple-800'
                        : sectionName === 'VIP'
                          ? 'border-amber-300 bg-amber-50 text-amber-800'
                          : sectionName === 'EARLY_BIRD'
                            ? 'border-cyan-300 bg-cyan-50 text-cyan-800'
                            : sectionName === 'AT_GATE'
                              ? 'border-slate-300 bg-slate-100 text-slate-700'
                              : 'border-blue-200 bg-blue-50 text-[#1041F0]'
                    }`}
                  >
                    {sectionName.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-[#475569]">Tier Deck</span>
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
                          ? 'border-[#1041F0] bg-[#1041F0] text-white shadow-md shadow-[#1041F0]/30 -translate-y-0.5'
                          : isAvailable
                            ? 'border-[#10B981]/60 bg-emerald-50/80 text-[#065F46] hover:border-[#10B981] hover:bg-emerald-100/80 hover:-translate-y-0.5 cursor-pointer'
                            : isHeld
                              ? 'border-[#F59E0B]/70 bg-amber-50 text-amber-800 cursor-not-allowed animate-pulse'
                              : 'bg-red-600 text-white border-red-700 shadow-inner cursor-not-allowed';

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
                              {isHeld || isBooked ? <Lock className="h-3 w-3 opacity-90" strokeWidth={1.75} /> : null}
                              <span>
                                {seat.rowLabel ? `${seat.rowLabel}-` : ''}
                                {seat.seatNumber}
                              </span>
                            </div>
                            <span className="mt-0.5 font-mono text-[10px] opacity-90">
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
          ))
        )}
      </div>
    </div>
  );
}
