import React from 'react';
import { AlertCircle, CheckCircle2, Info, Snowflake, X } from 'lucide-react';
import type { ToastItem, ToastTone } from '../types';

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

const TONE_BORDER: Record<ToastTone, string> = {
  cyan: 'border-[#38BDF8]/35',
  emerald: 'border-[#34D399]/35',
  violet: 'border-[#A78BFA]/35',
  rose: 'border-[#FB7185]/40',
};

const TONE_ICON_COLOR: Record<ToastTone, string> = {
  cyan: 'text-[#38BDF8]',
  emerald: 'text-[#34D399]',
  violet: 'text-[#A78BFA]',
  rose: 'text-[#FB7185]',
};

function ToastIcon({ tone }: { tone: ToastTone }) {
  const cls = `h-4 w-4 shrink-0 mt-0.5 ${TONE_ICON_COLOR[tone]}`;
  if (tone === 'emerald') return <CheckCircle2 className={cls} aria-hidden="true" />;
  if (tone === 'violet') return <Snowflake className={cls} aria-hidden="true" />;
  if (tone === 'rose') return <AlertCircle className={cls} aria-hidden="true" />;
  return <Info className={cls} aria-hidden="true" />;
}

export const ToastStack: React.FC<ToastStackProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Action notifications"
      className="fixed bottom-5 right-5 z-50 flex w-full max-w-sm flex-col gap-2 pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`oled-elevated pointer-events-auto flex items-start justify-between gap-3 rounded-lg px-3.5 py-2.5 ${TONE_BORDER[toast.tone]}`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <ToastIcon tone={toast.tone} />
            <div className="min-w-0">
              <p className="text-[12.5px] font-medium text-[#F1F5F9] leading-snug">
                {toast.title}
              </p>
              {toast.detail && (
                <p className="mt-0.5 font-mono text-[11px] text-[#94A3B8] truncate">
                  {toast.detail}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-[#8494AA] hover:text-[#F1F5F9] transition-colors cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
};
