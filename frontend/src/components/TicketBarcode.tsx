import { useMemo } from 'react';

interface TicketBarcodeProps {
  value: string;
  height?: number;
}

/**
 * Renders a crisp 1D Code-128 style vector barcode deterministically derived from `value`.
 */
export function TicketBarcode({ value, height = 48 }: TicketBarcodeProps) {
  const bars = useMemo(() => {
    const items: { x: number; width: number }[] = [];
    let cursor = 4;

    // Start guard
    items.push({ x: cursor, width: 2 });
    cursor += 4;
    items.push({ x: cursor, width: 1 });
    cursor += 3;

    const chars = value.split('');
    chars.forEach((ch, idx) => {
      const code = ch.charCodeAt(0);
      const w1 = ((code + idx) % 3) + 1;
      const g1 = ((code >> 2) % 2) + 1;
      const w2 = ((code >> 4) % 3) + 1;
      const g2 = ((code + idx * 3) % 2) + 1;

      items.push({ x: cursor, width: w1 });
      cursor += w1 + g1;
      items.push({ x: cursor, width: w2 });
      cursor += w2 + g2;
    });

    // Stop guard
    items.push({ x: cursor, width: 1 });
    cursor += 3;
    items.push({ x: cursor, width: 2 });
    cursor += 6;

    return { items, totalWidth: cursor };
  }, [value]);

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox={`0 0 ${bars.totalWidth} ${height}`}
        className="h-12 w-full max-w-[260px]"
        role="img"
        aria-label={`Barcode ${value}`}
      >
        <rect x="0" y="0" width={bars.totalWidth} height={height} fill="#FFFFFF" />
        {bars.items.map((bar, idx) => (
          <rect key={idx} x={bar.x} y={2} width={bar.width} height={height - 4} fill="#0B1536" />
        ))}
      </svg>
      <span className="mt-1 font-mono text-[10px] tracking-[0.2em] text-[#475569]">{value}</span>
    </div>
  );
}
