import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { getDaemonBaseUrl } from '../services/daemonApi';

interface ViewStatePanelProps {
  variant: 'loading' | 'error';
  title?: string;
  message?: string | null;
  onRetry?: () => void;
  compact?: boolean;
}

export const ViewStatePanel: React.FC<ViewStatePanelProps> = ({
  variant,
  title,
  message,
  onRetry,
  compact = false,
}) => {
  const baseUrl = getDaemonBaseUrl();
  const targetLabel = baseUrl || 'same-origin (/api/*)';

  if (variant === 'loading') {
    return (
      <div
        role="status"
        aria-live="polite"
        className={`flex flex-1 flex-col items-center justify-center bg-[#07090E] text-center ${
          compact ? 'p-5' : 'px-6 py-16'
        }`}
      >
        <div className="h-4 w-4 rounded-full border-2 border-white/15 border-t-[#38BDF8] animate-spin" />
        <p className="mt-3 text-[12.5px] font-medium text-[#F1F5F9]">
          {title ?? 'Connecting to DataSaver daemon…'}
        </p>
        <p className="mt-1 font-mono text-[11px] text-[#8494AA]">
          {targetLabel}
        </p>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className={`flex flex-1 flex-col items-center justify-center bg-[#07090E] text-center ${
        compact ? 'p-5' : 'px-6 py-16'
      }`}
    >
      <AlertCircle className="h-5 w-5 text-[#FB7185]" aria-hidden="true" />
      <p className="mt-2.5 text-[13px] font-semibold text-[#F1F5F9]">
        {title ?? 'Daemon connection unavailable'}
      </p>
      <p className="mt-1 max-w-md text-[12px] leading-relaxed text-[#94A3B8]">
        {message ?? 'Unable to reach the DataSaver backend API.'}
      </p>
      <p className="mt-2 font-mono text-[11px] text-[#8494AA]">
        Target: {targetLabel}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-white/[0.06] px-3 py-1.5 text-[12px] font-medium text-[#F1F5F9] hover:bg-white/[0.1] transition-colors cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#38BDF8]" aria-hidden="true" />
          Retry connection
        </button>
      )}
    </div>
  );
};
