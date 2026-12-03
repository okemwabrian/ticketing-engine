interface EventPulseLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export function EventPulseLogo({ variant = 'light', size = 'md' }: EventPulseLogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  const wordmarkColor = variant === 'light' ? 'text-white' : 'text-[#0B1536]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`ep-grad-${variant}`} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={variant === 'light' ? '#FFFFFF' : '#1041F0'} stopOpacity={variant === 'light' ? '0.24' : '1'} />
            <stop offset="100%" stopColor={variant === 'light' ? '#0B1536' : '#0B1536'} stopOpacity={variant === 'light' ? '0.45' : '1'} />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="11"
          fill={`url(#ep-grad-${variant})`}
          stroke={variant === 'light' ? 'rgba(255,255,255,0.4)' : '#1041F0'}
          strokeWidth="1.5"
        />
        {/* Ticket stub silhouette with side notches */}
        <path
          d="M10 13.5C10 12.1193 11.1193 11 12.5 11H27.5C28.8807 11 30 12.1193 30 13.5V16.8C28.7 16.8 27.6 17.9 27.6 19.25C27.6 20.6 28.7 21.7 30 21.7V26.5C30 27.8807 28.8807 29 27.5 29H12.5C11.1193 29 10 27.8807 10 26.5V21.7C11.3 21.7 12.4 20.6 12.4 19.25C12.4 17.9 11.3 16.8 10 16.8V13.5Z"
          stroke="white"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        {/* Internal pulse wave */}
        <path
          d="M13.5 20H16.5L18.4 15.8L21.3 24.2L23.5 18.6L25 20H26.8"
          stroke={variant === 'light' ? '#FFFFFF' : '#93C5FD'}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-bold tracking-tight lowercase ${textSize} ${wordmarkColor}`}>
        eventpulse
      </span>
    </span>
  );
}
