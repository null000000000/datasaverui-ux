import React, { useEffect } from 'react';
import { Snowflake, X } from 'lucide-react';

export interface FreezeTarget {
  pid: number;
  name: string;
  ramMb: number;
}

interface FreezeConfirmModalProps {
  target: FreezeTarget | null;
  busy: boolean;
  onCancel: () => void;
  onConfirm: (pid: number) => void;
}

export const FreezeConfirmModal: React.FC<FreezeConfirmModalProps> = ({
  target,
  busy,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    if (!target) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        e.preventDefault();
        onCancel();
      } else if (e.key === 'Enter' && !busy) {
        e.preventDefault();
        onConfirm(target.pid);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [target, busy, onCancel, onConfirm]);

  if (!target) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="freeze-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="oled-elevated w-full max-w-md rounded-lg p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#A78BFA]/30 bg-[#A78BFA]/10 text-[#A78BFA]">
              <Snowflake className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="freeze-modal-title"
                className="text-[14.5px] font-semibold text-[#F1F5F9]"
              >
                Confirm Deep Freeze
              </h2>
              <p className="font-mono text-[11px] text-[#94A3B8] tabular-num">
                {target.name} · PID {target.pid} · {target.ramMb.toLocaleString()} MB
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            aria-label="Close confirmation dialog"
            className="rounded p-1 text-[#8494AA] hover:text-[#F1F5F9] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-4 text-[12.5px] leading-relaxed text-[#94A3B8]">
          Invokes <span className="font-mono text-[#F1F5F9]">NtSuspendProcess</span> to suspend all threads and drop CPU &amp; background network usage to{' '}
          <span className="font-mono text-[#A78BFA]">0.0%</span>. Resume anytime with{' '}
          <kbd className="desktop-kbd mx-0.5">R</kbd> or the Resume button.
        </p>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.065] pt-4">
          <span className="flex items-center gap-1.5 text-[11px] text-[#8494AA]">
            <kbd className="desktop-kbd">Esc</kbd> Cancel
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={onCancel}
              className="rounded-md bg-white/[0.04] px-3 py-1.5 text-[12px] font-medium text-[#94A3B8] hover:bg-white/[0.08] hover:text-[#F1F5F9] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onConfirm(target.pid)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#A78BFA] px-3.5 py-1.5 text-[12px] font-semibold text-[#07090E] hover:bg-[#A78BFA]/90 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Snowflake className="h-3.5 w-3.5" aria-hidden="true" />
              {busy ? 'Freezing…' : 'Deep Freeze'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
