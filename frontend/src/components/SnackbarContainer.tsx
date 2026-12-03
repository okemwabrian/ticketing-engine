import { AlertTriangle, CheckCircle2, Info, ShieldAlert, X } from 'lucide-react';
import { useToast, type ToastVariant } from '../context/ToastContext';

const STYLES: Record<ToastVariant, { border: string; bg: string; icon: string; title: string }> = {
  success: {
    border: 'border-emerald-300',
    bg: 'bg-white',
    icon: 'bg-emerald-50 text-[#10B981]',
    title: 'text-emerald-950',
  },
  error: {
    border: 'border-[#E11D48]',
    bg: 'bg-[#FFF1F2]',
    icon: 'bg-[#E11D48]/15 text-[#E11D48]',
    title: 'text-[#881337]',
  },
  warning: {
    border: 'border-amber-300',
    bg: 'bg-amber-50',
    icon: 'bg-amber-100 text-[#F59E0B]',
    title: 'text-amber-950',
  },
  info: {
    border: 'border-[#1041F0]/30',
    bg: 'bg-white',
    icon: 'bg-blue-50 text-[#1041F0]',
    title: 'text-[#0B1536]',
  },
};

export function SnackbarContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="no-print pointer-events-none fixed right-5 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const s = STYLES[toast.variant];
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'error'
              ? ShieldAlert
              : toast.variant === 'warning'
                ? AlertTriangle
                : Info;

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 shadow-xl transition-all duration-300 ${s.border} ${s.bg}`}
          >
            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${s.icon}`}>
              <Icon className="h-4 w-4" strokeWidth={1.75} />
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-xs font-bold ${s.title}`}>{toast.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#475569]">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Close notification"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-900/5 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
