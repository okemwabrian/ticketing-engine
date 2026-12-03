import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';

export type AlertVariant = 'conflict' | 'error' | 'success' | 'info';

interface AlertBannerProps {
  variant?: AlertVariant;
  title?: string;
  message: string;
  httpStatus?: number;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_STYLES: Record<
  AlertVariant,
  { container: string; iconBg: string; titleColor: string; textColor: string; badge: string }
> = {
  conflict: {
    container: 'border-[#E11D48] bg-[#FFF1F2] shadow-sm',
    iconBg: 'bg-[#E11D48]/10 text-[#E11D48] border-[#E11D48]/30',
    titleColor: 'text-[#881337]',
    textColor: 'text-[#9F1239]',
    badge: 'bg-[#E11D48] text-white border-[#E11D48]',
  },
  error: {
    container: 'border-rose-300 bg-[#FFF1F2]',
    iconBg: 'bg-rose-100 text-[#E11D48] border-rose-200',
    titleColor: 'text-rose-900',
    textColor: 'text-rose-800',
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
  },
  success: {
    container: 'border-emerald-300 bg-emerald-50',
    iconBg: 'bg-emerald-100 text-[#10B981] border-emerald-200',
    titleColor: 'text-emerald-950',
    textColor: 'text-emerald-800',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  info: {
    container: 'border-[#1041F0]/30 bg-blue-50',
    iconBg: 'bg-[#1041F0]/10 text-[#1041F0] border-[#1041F0]/25',
    titleColor: 'text-[#0B1536]',
    textColor: 'text-slate-700',
    badge: 'bg-[#1041F0]/10 text-[#1041F0] border-[#1041F0]/30',
  },
};

export function AlertBanner({
  variant = 'info',
  title,
  message,
  httpStatus,
  onDismiss,
  className = '',
}: AlertBannerProps) {
  const styles = VARIANT_STYLES[variant];

  const Icon =
    variant === 'conflict'
      ? ShieldAlert
      : variant === 'error'
        ? AlertTriangle
        : variant === 'success'
          ? CheckCircle2
          : Info;

  return (
    <div
      role="alert"
      className={`flex items-start gap-3 rounded-xl border p-4 transition-all ${styles.container} ${className}`}
    >
      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${styles.iconBg}`}>
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          {httpStatus ? (
            <span className={`rounded border px-1.5 py-0.5 font-mono text-[11px] font-semibold ${styles.badge}`}>
              HTTP {httpStatus}
            </span>
          ) : null}
          {title ? <h4 className={`text-sm font-semibold ${styles.titleColor}`}>{title}</h4> : null}
        </div>
        <p className={`mt-1 text-sm leading-relaxed ${styles.textColor}`}>{message}</p>
      </div>

      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="rounded-lg p-1 text-slate-400 transition-colors hover:bg-slate-900/5 hover:text-slate-700"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      ) : null}
    </div>
  );
}
