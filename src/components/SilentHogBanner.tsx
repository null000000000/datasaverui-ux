import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { SilentHogAlert } from '../types';

interface SilentHogBannerProps {
  hogs: SilentHogAlert[];
  busyPid: number | null;
  onTrim: (pid: number) => void;
  onRequestFreeze: (hog: SilentHogAlert) => void;
}

export const SilentHogBanner: React.FC<SilentHogBannerProps> = ({
  hogs,
  busyPid,
  onTrim,
  onRequestFreeze,
}) => {
  if (hogs.length === 0) return null;

  return (
    <section
      aria-label="Silent Hog Detector Alerts"
      className="border-b border-white/[0.065] bg-[#FB7185]/[0.045] px-5 py-2"
    >
      <div className="divide-y divide-white/[0.05]">
        {hogs.map((hog, idx) => {
          const isBusy = busyPid === hog.pid;
          const usageDescription =
            hog.reason === 'both'
              ? `${hog.ramMb.toLocaleString()} MB RAM & ${hog.netKbps} KB/s in background`
              : hog.reason === 'network'
              ? `${hog.netKbps} KB/s background network`
              : `${hog.ramMb.toLocaleString()} MB RAM in background`;

          return (
            <div
              key={hog.pid}
              className="flex flex-wrap items-center justify-between gap-3 py-1.5"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12px] min-w-0">
                {idx === 0 ? (
                  <AlertTriangle className="h-3.5 w-3.5 text-[#FB7185] shrink-0" aria-hidden="true" />
                ) : (
                  <span className="w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span className="text-[#FB7185] font-medium">Silent Hog</span>
                <span className="text-white/15" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono font-medium text-[#F1F5F9]">{hog.name}</span>
                <span className="text-[#94A3B8]">is using</span>
                <span className="font-mono font-medium text-[#FB7185] tabular-num">
                  {usageDescription}
                </span>
                <span className="font-mono text-[11px] text-[#8494AA] tabular-num">
                  PID {hog.pid}
                </span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onTrim(hog.pid)}
                  className="text-[11.5px] font-medium text-[#38BDF8] hover:text-[#7DD3FC] transition-colors duration-150 whitespace-nowrap disabled:opacity-40 cursor-pointer"
                >
                  Trim
                </button>
                <span className="h-3 w-px bg-white/10" aria-hidden="true" />
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => onRequestFreeze(hog)}
                  className="text-[11.5px] font-medium text-[#A78BFA] hover:text-[#C4B5FD] transition-colors duration-150 whitespace-nowrap disabled:opacity-40 cursor-pointer"
                >
                  Deep Freeze
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
