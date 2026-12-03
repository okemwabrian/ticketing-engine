interface EventPulseLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
}

export function EventPulseLogo({ variant = 'light', size = 'md' }: EventPulseLogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';
  const wordmarkColor = variant === 'light' ? 'text-white' : 'text-[#0B1536]';
  const accentColor = variant === 'light' ? 'text-blue-200' : 'text-[#1041F0]';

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
          <linearGradient id={`ep-badge-${variant}`} x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1041F0" />
            <stop offset="100%" stopColor="#0B1536" />
          </linearGradient>
        </defs>
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10"
          fill={`url(#ep-badge-${variant})`}
          stroke={variant === 'light' ? 'rgba(255,255,255,0.45)' : '#1041F0'}
          strokeWidth="1.5"
        />
        <path
          d="M9.5 13.5C9.5 12.1193 10.6193 11 12 11H28C29.3807 11 30.5 12.1193 30.5 13.5V17.1C29.15 17.1 28.05 18.2 28.05 19.55C28.05 20.9 29.15 22 30.5 22V26.5C30.5 27.8807 29.3807 29 28 29H12C10.6193 29 9.5 27.8807 9.5 26.5V22C10.85 22 11.95 20.9 11.95 19.55C11.95 18.2 10.85 17.1 9.5 17.1V13.5Z"
          stroke="white"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M13 20H16.2L18.1 15.2L21.2 24.4L23.5 18.2L25 20H27"
          stroke="#60A5FA"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className={`font-bold tracking-tight ${textSize} ${wordmarkColor}`}>
        Event<span className={accentColor}>Pulse</span>
      </span>
    </span>
  );
}
