export function formatCurrency(amount: number | string | undefined): string {
  const numeric = typeof amount === 'string' ? parseFloat(amount) : (amount ?? 0);
  if (Number.isNaN(numeric)) return 'KES 0';
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function formatEventDate(isoString?: string): string {
  if (!isoString) return 'Date TBA';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatTimeRange(startTime?: string, endTime?: string): string {
  if (!startTime) return 'Schedule TBA';
  const start = new Date(startTime);
  if (Number.isNaN(start.getTime())) return startTime;
  const startFormatted = formatEventDate(startTime);
  if (!endTime) return startFormatted;
  const end = new Date(endTime);
  if (Number.isNaN(end.getTime())) return startFormatted;
  const endTimeOnly = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(end);
  return `${startFormatted} – ${endTimeOnly}`;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function generateDeterministicReference(bookingId: number | string): string {
  return `EP-2026-${String(bookingId).padStart(5, '0')}`;
}

export function generateDeterministicTicketCode(bookingId: number | string, eventId?: number | string): string {
  return `EVT-QR-${String(eventId ?? '00').padStart(2, '0')}-${String(bookingId).padStart(6, '0')}`;
}
