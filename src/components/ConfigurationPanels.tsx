import React, { useEffect, useState } from 'react';
import { Ban, ShieldCheck } from 'lucide-react';
import type { DnsMetrics, QuotaMetrics } from '../types';
import { ToggleSwitch } from './ToggleSwitch';

interface ConfigurationPanelsProps {
  quota: QuotaMetrics;
  dns: DnsMetrics;
  savingQuota: boolean;
  blockingDomain: boolean;
  dnsToggleBusy?: boolean;
  onSaveQuota: (payload: {
    monthlyQuotaGb: number;
    renewalDay: number;
    autoSwitchSurvival: boolean;
  }) => Promise<boolean>;
  onBlockDomain: (domain: string) => Promise<boolean>;
  onToggleDns: (enabled: boolean) => void;
}

const QUOTA_PRESETS = [140, 250, 400, 600];

export const ConfigurationPanels: React.FC<ConfigurationPanelsProps> = ({
  quota,
  dns,
  savingQuota,
  blockingDomain,
  dnsToggleBusy = false,
  onSaveQuota,
  onBlockDomain,
  onToggleDns,
}) => {
  const [monthlyQuotaInput, setMonthlyQuotaInput] = useState(String(quota.monthlyQuotaGb));
  const [renewalDayInput, setRenewalDayInput] = useState(String(quota.renewalDay));
  const [autoSwitch, setAutoSwitch] = useState(quota.autoSwitchSurvival);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  const [domainInput, setDomainInput] = useState('');
  const [domainError, setDomainError] = useState<string | null>(null);

  useEffect(() => {
    setMonthlyQuotaInput(String(quota.monthlyQuotaGb));
    setRenewalDayInput(String(quota.renewalDay));
    setAutoSwitch(quota.autoSwitchSurvival);
  }, [quota.monthlyQuotaGb, quota.renewalDay, quota.autoSwitchSurvival]);

  const handleQuotaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuotaError(null);
    const parsedQuota = Number(monthlyQuotaInput);
    const parsedRenewal = Number(renewalDayInput);

    if (!Number.isFinite(parsedQuota) || parsedQuota < 10 || parsedQuota > 10000) {
      setQuotaError('Monthly quota must be between 10 and 10,000 GB.');
      return;
    }
    if (!Number.isInteger(parsedRenewal) || parsedRenewal < 1 || parsedRenewal > 28) {
      setQuotaError('Renewal day must be an integer between 1 and 28.');
      return;
    }

    await onSaveQuota({
      monthlyQuotaGb: Math.round(parsedQuota),
      renewalDay: parsedRenewal,
      autoSwitchSurvival: autoSwitch,
    });
  };

  const handleBlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDomainError(null);
    const trimmed = domainInput.trim();
    if (!trimmed) {
      setDomainError('Enter a domain name to sinkhole (e.g. ads.example.com).');
      return;
    }
    const ok = await onBlockDomain(trimmed);
    if (ok) {
      setDomainInput('');
    }
  };

  const parsedPreviewQuota = Number(monthlyQuotaInput) || quota.monthlyQuotaGb;
  const baselineDailyGb = (parsedPreviewQuota / 30).toFixed(2);

  return (
    <section
      aria-label="DNS Blocklist and Quota configuration"
      className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.065]"
    >
      {/* Left 7 cols: Full-Bleed Custom DNS Blocklist & Live Blocked Feed */}
      <div className="lg:col-span-7 flex min-h-0 flex-col bg-[#07090E]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.065] px-6 py-4">
          <div>
            <h2 className="text-[14px] font-semibold text-[#F1F5F9] tracking-tight">
              Custom DNS Blocklist &amp; Live Feed
            </h2>
            <p className="mt-0.5 text-[12px] text-[#8494AA]">
              Local sinkhole resolves blocked hosts to <span className="font-mono text-[#94A3B8]">0.0.0.0</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] text-[#94A3B8]">Sinkhole</span>
            <ToggleSwitch
              checked={dns.enabled}
              disabled={dnsToggleBusy}
              onChange={onToggleDns}
              accent="emerald"
              label="Toggle DNS Sinkhole"
            />
          </div>
        </div>

        {/* Add Domain Form */}
        <div className="border-b border-white/[0.065] px-6 py-4 bg-[#0D111A]/50">
          <form onSubmit={handleBlockSubmit} className="flex items-center gap-2.5">
            <input
              type="text"
              value={domainInput}
              onChange={(e) => {
                setDomainInput(e.target.value);
                if (domainError) setDomainError(null);
              }}
              placeholder="Add domain to block (e.g. ads.example.com)"
              aria-label="Domain to block"
              className="h-9 flex-1 rounded-md border border-[#1E293B] bg-[#07090E] px-3 font-mono text-[12.5px] text-[#F1F5F9] placeholder-[#8494AA] focus:border-[#34D399] focus:outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={blockingDomain}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#34D399] px-4 text-[12px] font-semibold text-[#07090E] hover:bg-[#34D399]/90 transition-colors duration-150 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Ban className="h-3.5 w-3.5" aria-hidden="true" />
              {blockingDomain ? 'Blocking…' : 'Block'}
            </button>
          </form>

          {domainError && (
            <p role="alert" className="mt-2 text-[12px] text-[#FB7185]">
              {domainError}
            </p>
          )}

          {dns.customBlocklist.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#94A3B8]">
              <span className="text-[#8494AA]">Custom rules ({dns.customBlocklist.length}):</span>
              {dns.customBlocklist.slice(0, 6).map((dom) => (
                <span key={dom} className="font-mono text-[#F1F5F9]">
                  {dom}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Live Scrollable Feed */}
        <div className="flex flex-1 min-h-0 flex-col px-6 py-4">
          <div className="flex items-center justify-between text-[11px] text-[#8494AA] pb-2.5 border-b border-white/[0.065]">
            <span>Latest 15 blocked queries</span>
            <span className="font-mono tabular-num">
              {dns.blockedQueries.toLocaleString()} blocked · {dns.cachedHits.toLocaleString()} cached
            </span>
          </div>

          {dns.blockedFeed.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-12 text-center">
              <ShieldCheck className="h-6 w-6 text-[#8494AA]" aria-hidden="true" />
              <p className="mt-2 text-[13px] font-medium text-[#F1F5F9]">
                No blocked queries recorded yet
              </p>
              <p className="mt-1 text-[12px] text-[#8494AA] max-w-xs">
                Blocked ad and telemetry DNS requests stream here in real time.
              </p>
            </div>
          ) : (
            <ul
              aria-label="Live blocked DNS feed"
              className="flex-1 overflow-y-auto divide-y divide-white/[0.045] pr-1"
            >
              {dns.blockedFeed.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 font-mono text-[12px]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[#FB7185] font-semibold shrink-0" aria-hidden="true">
                      ×
                    </span>
                    <span className="text-[#F1F5F9] truncate">{item.domain}</span>
                    <span className="text-[#8494AA] shrink-0">→</span>
                    <span className="text-[#34D399] shrink-0">{item.target}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-[#8494AA] shrink-0 tabular-num">
                    <span className="hidden sm:inline">{item.source}</span>
                    <span>{item.timestamp}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Right 5 cols: Seamless Quota Budget Panel */}
      <form
        onSubmit={handleQuotaSubmit}
        className="lg:col-span-5 flex flex-col justify-between bg-[#0D111A]/45 px-6 py-4"
      >
        <div>
          <div className="border-b border-white/[0.065] pb-4">
            <h2 className="text-[14px] font-semibold text-[#F1F5F9] tracking-tight">
              Quota Budget Settings
            </h2>
            <p className="mt-0.5 text-[12px] text-[#8494AA]">
              Also reachable from any view with <kbd className="desktop-kbd mx-0.5">B</kbd>
            </p>
          </div>

          <div className="mt-5 space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="monthly-quota-input"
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
                id="monthly-quota-input"
                type="number"
                min={10}
                max={10000}
                value={monthlyQuotaInput}
                onChange={(e) => setMonthlyQuotaInput(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-[#1E293B] bg-[#07090E] px-3 font-mono text-[13px] text-[#F1F5F9] tabular-num focus:border-[#34D399] focus:outline-none transition-colors"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="renewal-day-input"
                  className="text-[12px] font-medium text-[#F1F5F9]"
                >
                  Renewal Day (1–28)
                </label>
                <span className="font-mono text-[11px] text-[#8494AA] tabular-num">
                  {quota.daysUntilRenewal}d left in cycle
                </span>
              </div>
              <input
                id="renewal-day-input"
                type="number"
                min={1}
                max={28}
                value={renewalDayInput}
                onChange={(e) => setRenewalDayInput(e.target.value)}
                className="mt-1.5 h-9 w-full rounded-md border border-[#1E293B] bg-[#07090E] px-3 font-mono text-[13px] text-[#F1F5F9] tabular-num focus:border-[#34D399] focus:outline-none transition-colors"
              />
            </div>

            <div className="flex items-start justify-between gap-4 border-t border-white/[0.065] pt-4">
              <div>
                <label
                  htmlFor="auto-survival-toggle"
                  className="text-[12.5px] font-medium text-[#F1F5F9] cursor-pointer"
                >
                  Auto-Switch to Quota Survival
                </label>
                <p className="mt-0.5 text-[12px] text-[#8494AA]">
                  Enforce 360p video cap and strict DNS blocking when daily usage exceeds budget.
                </p>
              </div>
              <ToggleSwitch
                id="auto-survival-toggle"
                checked={autoSwitch}
                onChange={setAutoSwitch}
                accent="emerald"
                label="Auto-Switch to Quota Survival when over daily budget"
              />
            </div>

            {quotaError && (
              <p role="alert" className="text-[12px] text-[#FB7185]">
                {quotaError}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/[0.065] pt-4">
          <div className="text-[12px] text-[#94A3B8]">
            Baseline:{' '}
            <span className="font-mono font-medium text-[#F1F5F9] tabular-num">
              {baselineDailyGb} GB/day
            </span>
          </div>
          <button
            type="submit"
            disabled={savingQuota}
            className="rounded-md bg-[#34D399] px-4 py-1.5 text-[12px] font-semibold text-[#07090E] hover:bg-[#34D399]/90 transition-colors duration-150 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {savingQuota ? 'Saving…' : 'Save'}
          </button>
        </div>
      </form>
    </section>
  );
};
