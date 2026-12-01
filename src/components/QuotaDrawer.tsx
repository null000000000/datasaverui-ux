import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { QuotaMetrics } from '../types';
import { ToggleSwitch } from './ToggleSwitch';
import { ViewStatePanel } from './ViewStatePanel';

interface QuotaDrawerProps {
  open: boolean;
  quota: QuotaMetrics | null;
  loading: boolean;
  connectionError: string | null;
  saving: boolean;
  onRetry: () => void;
  onClose: () => void;
  onSave: (payload: {
    monthlyQuotaGb: number;
    renewalDay: number;
    autoSwitchSurvival: boolean;
  }) => Promise<boolean>;
}

const QUOTA_PRESETS = [140, 250, 400, 600];

export const QuotaDrawer: React.FC<QuotaDrawerProps> = ({
  open,
  quota,
  loading,
  connectionError,
  saving,
  onRetry,
  onClose,
  onSave,
}) => {
  const [monthlyQuotaInput, setMonthlyQuotaInput] = useState(
    quota ? String(quota.monthlyQuotaGb) : ''
  );
  const [renewalDayInput, setRenewalDayInput] = useState(
    quota ? String(quota.renewalDay) : ''
  );
  const [autoSwitch, setAutoSwitch] = useState(quota?.autoSwitchSurvival ?? false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && quota) {
      setMonthlyQuotaInput(String(quota.monthlyQuotaGb));
      setRenewalDayInput(String(quota.renewalDay));
      setAutoSwitch(quota.autoSwitchSurvival);
      setError(null);
    }
  }, [open, quota]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, saving, onClose]);

  if (!open) return null;

  if (!quota) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quota-drawer-title"
        className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[1px]"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="flex h-full w-full max-w-[380px] flex-col border-l border-white/[0.08] bg-[#0D111A] shadow-2xl shadow-black/80">
          <div className="flex items-center justify-between border-b border-white/[0.065] px-5 py-4">
            <div>
              <h2
                id="quota-drawer-title"
                className="text-[14px] font-semibold text-[#F1F5F9] tracking-tight"
              >
                Quota Budget Settings
              </h2>
              <p className="mt-0.5 text-[11.5px] text-[#8494AA]">
                Monthly data cap &amp; billing cycle
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Quota Budget drawer"
              className="rounded p-1 text-[#8494AA] hover:text-[#F1F5F9] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <ViewStatePanel
            variant={loading ? 'loading' : 'error'}
            title={loading ? 'Loading quota settings…' : 'Quota settings unavailable'}
            message={connectionError}
            onRetry={onRetry}
            compact
          />
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedQuota = Number(monthlyQuotaInput);
    const parsedRenewal = Number(renewalDayInput);

    if (!Number.isFinite(parsedQuota) || parsedQuota < 10 || parsedQuota > 10000) {
      setError('Monthly quota must be between 10 and 10,000 GB.');
      return;
    }
    if (!Number.isInteger(parsedRenewal) || parsedRenewal < 1 || parsedRenewal > 28) {
      setError('Renewal day must be an integer between 1 and 28.');
      return;
    }

    const ok = await onSave({
      monthlyQuotaGb: Math.round(parsedQuota),
      renewalDay: parsedRenewal,
      autoSwitchSurvival: autoSwitch,
    });
    if (ok) {
      onClose();
    }
  };

  const previewQuota = Number(monthlyQuotaInput) || quota.monthlyQuotaGb;
  const remainingGb = Math.max(0, previewQuota - quota.usedMonthGb);
  const projectedDaily = (remainingGb / Math.max(1, quota.daysUntilRenewal)).toFixed(2);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quota-drawer-title"
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex h-full w-full max-w-[380px] flex-col justify-between border-l border-white/[0.08] bg-[#0D111A] shadow-2xl shadow-black/80"
      >
        <div>
          <div className="flex items-center justify-between border-b border-white/[0.065] px-5 py-4">
            <div>
              <h2
                id="quota-drawer-title"
                className="text-[14px] font-semibold text-[#F1F5F9] tracking-tight"
              >
                Quota Budget Settings
              </h2>
              <p className="mt-0.5 text-[11.5px] text-[#8494AA]">
                Monthly data cap &amp; billing cycle
              </p>
            </div>
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              aria-label="Close Quota Budget drawer"
              className="rounded p-1 text-[#8494AA] hover:text-[#F1F5F9] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="space-y-5 p-5">
            {/* Monthly Quota */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="drawer-monthly-quota"
                  className="text-[12px] font-medium text-[#F1F5F9]"
                >
                  Monthly Quota (GB)
                </label>
                <div className="flex items-center gap-1">
                  {QUOTA_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setMonthlyQuotaInput(String(preset))}
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] transition-colors cursor-pointer ${
                        Number(monthlyQuotaInput) === preset
                          ? 'bg-[#34D399]/15 text-[#34D399]'
                          : 'text-[#8494AA] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
              <input
                id="drawer-monthly-quota"
                type="number"
                min={10}
                max={10000}
                value={monthlyQuotaInput}
                onChange={(e) => setMonthlyQuotaInput(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-[#1E293B] bg-[#07090E] px-3 font-mono text-[13px] text-[#F1F5F9] tabular-num focus:border-[#34D399] focus:outline-none transition-colors"
              />
            </div>

            {/* Renewal Day */}
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="drawer-renewal-day"
                  className="text-[12px] font-medium text-[#F1F5F9]"
                >
                  Renewal Day (1–28)
                </label>
                <span className="font-mono text-[11px] text-[#8494AA] tabular-num">
                  {quota.daysUntilRenewal}d until reset
                </span>
              </div>
              <input
                id="drawer-renewal-day"
                type="number"
                min={1}
                max={28}
                value={renewalDayInput}
                onChange={(e) => setRenewalDayInput(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-[#1E293B] bg-[#07090E] px-3 font-mono text-[13px] text-[#F1F5F9] tabular-num focus:border-[#34D399] focus:outline-none transition-colors"
              />
            </div>

            {/* Auto-Switch Toggle */}
            <div className="flex items-start justify-between gap-4 border-t border-white/[0.065] pt-4">
              <div>
                <label
                  htmlFor="drawer-auto-survival"
                  className="text-[12.5px] font-medium text-[#F1F5F9] cursor-pointer"
                >
                  Auto-Switch to Quota Survival
                </label>
                <p className="mt-1 text-[12px] leading-relaxed text-[#8494AA]">
                  Automatically lower video quality to 360p and enforce strict DNS filtering when daily usage exceeds budget.
                </p>
              </div>
              <ToggleSwitch
                id="drawer-auto-survival"
                checked={autoSwitch}
                onChange={setAutoSwitch}
                accent="emerald"
                label="Auto-Switch to Quota Survival when over daily budget"
              />
            </div>

            {/* Daily Budget Summary */}
            <div className="border-t border-white/[0.065] pt-4 space-y-2 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[#8494AA]">Used this billing cycle</span>
                <span className="font-mono text-[#F1F5F9] tabular-num">
                  {quota.usedMonthGb.toFixed(1)} GB
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#8494AA]">Projected remaining daily allowance</span>
                <span className="font-mono font-medium text-[#34D399] tabular-num">
                  {projectedDaily} GB/day
                </span>
              </div>
            </div>

            {error && (
              <p role="alert" className="text-[12px] text-[#FB7185]">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.065] px-5 py-3.5 bg-[#07090E]/70">
          <span className="flex items-center gap-1.5 text-[11px] text-[#8494AA]">
            <kbd className="desktop-kbd">Esc</kbd> to close
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-md bg-white/[0.04] px-3 py-1.5 text-[12px] font-medium text-[#94A3B8] hover:bg-white/[0.08] hover:text-[#F1F5F9] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-[#34D399] px-4 py-1.5 text-[12px] font-semibold text-[#07090E] hover:bg-[#34D399]/90 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
