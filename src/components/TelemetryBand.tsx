import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import type {
  DiskMetrics,
  DnsMetrics,
  QuotaMetrics,
  RamMetrics,
  TelemetryHistory,
} from '../types';
import { InteractiveChart } from './InteractiveChart';
import { ToggleSwitch } from './ToggleSwitch';

interface TelemetryBandProps {
  ram: RamMetrics;
  quota: QuotaMetrics;
  dns: DnsMetrics;
  disk: DiskMetrics;
  history: TelemetryHistory;
  pollIntervalSeconds: number;
  autoTrimBusy?: boolean;
  dnsToggleBusy?: boolean;
  cleaningTemp: boolean;
  onToggleAutoTrim: (enabled: boolean) => void;
  onToggleDns: (enabled: boolean) => void;
  onCleanTemp: () => void;
  onOpenQuotaDrawer: () => void;
}

function formatOffsetLabel(index: number, total: number, intervalSeconds: number): string {
  const stepsBack = Math.max(0, total - 1 - index);
  if (stepsBack === 0) return 'Live';
  const secondsAgo = Math.round(stepsBack * intervalSeconds);
  return `-${secondsAgo}s`;
}

export const TelemetryBand: React.FC<TelemetryBandProps> = ({
  ram,
  quota,
  dns,
  disk,
  history,
  pollIntervalSeconds,
  autoTrimBusy = false,
  dnsToggleBusy = false,
  cleaningTemp,
  onToggleAutoTrim,
  onToggleDns,
  onCleanTemp,
  onOpenQuotaDrawer,
}) => {
  const [ramHoverIdx, setRamHoverIdx] = useState<number | null>(null);
  const [netHoverIdx, setNetHoverIdx] = useState<number | null>(null);

  const safeTotalRamGb = ram.totalGb > 0 ? ram.totalGb : 0;
  const liveRamPct =
    safeTotalRamGb > 0 ? Math.min(100, Math.round((ram.usedGb / safeTotalRamGb) * 100)) : 0;
  const displayedRamPct =
    ramHoverIdx !== null && history.ramPct[ramHoverIdx] !== undefined
      ? history.ramPct[ramHoverIdx]
      : liveRamPct;
  const displayedRamGb =
    ramHoverIdx !== null && safeTotalRamGb > 0
      ? Number(((displayedRamPct / 100) * safeTotalRamGb).toFixed(1))
      : ram.usedGb;
  const ramCritical = displayedRamPct > 80;

  const activeSegPct =
    safeTotalRamGb > 0 ? Math.min(100, (ram.breakdownGb.active / safeTotalRamGb) * 100) : 0;
  const ecoSegPct =
    safeTotalRamGb > 0 ? Math.min(100, (ram.breakdownGb.ecoQos / safeTotalRamGb) * 100) : 0;
  const frozenSegPct =
    safeTotalRamGb > 0 ? Math.min(100, (ram.breakdownGb.frozen / safeTotalRamGb) * 100) : 0;
  const systemSegPct =
    safeTotalRamGb > 0 ? Math.min(100, (ram.breakdownGb.system / safeTotalRamGb) * 100) : 0;

  const quotaPct =
    quota.monthlyQuotaGb > 0
      ? Math.min(100, Math.round((quota.usedMonthGb / quota.monthlyQuotaGb) * 100))
      : 0;
  const quotaOver = !quota.onBudget;

  const displayedRx =
    netHoverIdx !== null && history.rxKbps[netHoverIdx] !== undefined
      ? history.rxKbps[netHoverIdx]
      : quota.rxKbps;
  const displayedTx =
    netHoverIdx !== null && history.txKbps[netHoverIdx] !== undefined
      ? history.txKbps[netHoverIdx]
      : quota.txKbps;

  const hasSavedData = dns.totalSavedMb > 0;
  const dnsSharePct = hasSavedData ? Math.round((dns.dnsSavedMb / dns.totalSavedMb) * 100) : 0;
  const mv3SharePct = hasSavedData ? Math.max(0, 100 - dnsSharePct) : 0;

  const diskUsedPct = Math.min(100, Math.max(0, Math.round(100 - disk.freePercent)));
  const diskCritical = disk.slcCacheWarning;

  return (
    <section
      aria-label="Live telemetry deck"
      className="grid grid-cols-1 xl:grid-cols-12 border-b border-white/[0.065] bg-[#0D111A]/65 divide-y xl:divide-y-0 xl:divide-x divide-white/[0.065]"
    >
      {/* Pane 1 (4 cols): Smart RAM Engine + Interactive RAM Pressure Graph */}
      <div className="xl:col-span-4 flex flex-col justify-between px-5 py-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-[12px] font-medium text-[#94A3B8]">
                Smart RAM Engine
              </h2>
              {ramHoverIdx !== null && (
                <span className="font-mono text-[10.5px] text-[#8494AA] tabular-num">
                  {formatOffsetLabel(ramHoverIdx, history.ramPct.length, pollIntervalSeconds)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="auto-trim-toggle"
                className="text-[11px] text-[#8494AA] hover:text-[#94A3B8] cursor-pointer select-none whitespace-nowrap transition-colors"
              >
                Auto-Trim
              </label>
              <ToggleSwitch
                id="auto-trim-toggle"
                checked={ram.autoTrim}
                disabled={autoTrimBusy}
                onChange={onToggleAutoTrim}
                accent="cyan"
                label="Toggle Auto-Trim"
              />
            </div>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="font-mono text-[24px] font-semibold tracking-tight text-[#F1F5F9] tabular-num leading-none">
              {displayedRamGb.toFixed(1)}
              <span className="text-[12.5px] font-normal text-[#8494AA]">
                {' '}
                / {ram.totalGb.toFixed(0)} GB
              </span>
            </div>
            <span
              className={`font-mono text-[12px] font-medium tabular-num ${
                ramCritical ? 'text-[#FB7185]' : 'text-[#94A3B8]'
              }`}
            >
              {displayedRamPct}%{ramCritical ? ' High' : ''}
            </span>
          </div>

          {/* Interactive RAM Chart with 80% threshold guide & crosshair */}
          <div className="mt-3">
            <InteractiveChart
              values={history.ramPct}
              stroke={ramCritical ? '#FB7185' : '#38BDF8'}
              min={30}
              max={100}
              thresholdValue={80}
              thresholdColor="#FB7185"
              height={64}
              hoveredIndex={ramHoverIdx}
              onHoverIndex={setRamHoverIdx}
              label="Interactive RAM utilization history"
            />
          </div>

          {/* Segmented Memory Composition Rail */}
          <div
            className="mt-2 flex h-[3px] w-full overflow-hidden rounded-full bg-white/[0.06] gap-[1px]"
            title={`Active ${ram.breakdownGb.active} GB · EcoQoS ${ram.breakdownGb.ecoQos} GB · Frozen ${ram.breakdownGb.frozen} GB · System ${ram.breakdownGb.system} GB`}
          >
            <div
              className={`h-full transition-[width] duration-300 ${
                ramCritical ? 'bg-[#FB7185]' : 'bg-[#38BDF8]'
              }`}
              style={{ width: `${activeSegPct}%` }}
            />
            <div
              className="h-full bg-[#34D399]/80 transition-[width] duration-300"
              style={{ width: `${ecoSegPct}%` }}
            />
            <div
              className="h-full bg-[#A78BFA]/85 transition-[width] duration-300"
              style={{ width: `${frozenSegPct}%` }}
            />
            <div
              className="h-full bg-white/20 transition-[width] duration-300"
              style={{ width: `${systemSegPct}%` }}
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px] text-[#94A3B8]">
          <span className="font-mono tabular-num">
            <span className="font-sans text-[#8494AA]">Reclaimed </span>
            <span className="text-[#F1F5F9]">{ram.reclaimedMb.toLocaleString()} MB</span>
          </span>
          <span className="font-mono tabular-num text-[#8494AA]">
            <span className="text-[#F1F5F9]">{ram.ecoQosCount}</span> EcoQoS ·{' '}
            <span className="text-[#F1F5F9]">{ram.frozenCount}</span> Frozen
          </span>
        </div>
      </div>

      {/* Pane 2 (4 cols): Monthly Quota & Live Interactive Bandwidth */}
      <div className="xl:col-span-4 flex flex-col justify-between px-5 py-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onOpenQuotaDrawer}
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#94A3B8] hover:text-[#F1F5F9] transition-colors cursor-pointer"
              title="Edit Monthly Quota Budget (B)"
            >
              Monthly Quota
              <SlidersHorizontal className="h-3 w-3 text-[#8494AA]" aria-hidden="true" />
            </button>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${
                quotaOver ? 'text-[#FB7185]' : 'text-[#34D399]'
              }`}
            >
              {quotaOver ? (
                <AlertCircle className="h-3 w-3" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              )}
              {quotaOver ? 'Over Budget' : 'On Budget'}
            </span>
          </div>

          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <div className="font-mono text-[24px] font-semibold tracking-tight text-[#F1F5F9] tabular-num leading-none">
              {quota.usedMonthGb.toFixed(1)}
              <span className="text-[12.5px] font-normal text-[#8494AA]">
                {' '}
                / {quota.monthlyQuotaGb} GB
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[11.5px] tabular-num whitespace-nowrap">
              {netHoverIdx !== null && (
                <span className="text-[10.5px] text-[#8494AA] mr-0.5">
                  {formatOffsetLabel(netHoverIdx, history.rxKbps.length, pollIntervalSeconds)}
                </span>
              )}
              <span className="inline-flex items-center text-[#38BDF8]">
                <ArrowDown className="h-3 w-3" aria-hidden="true" />
                {displayedRx}
              </span>
              <span className="inline-flex items-center text-[#94A3B8]">
                <ArrowUp className="h-3 w-3" aria-hidden="true" />
                {displayedTx}
              </span>
              <span className="text-[10px] text-[#8494AA]">KB/s</span>
            </div>
          </div>

          {/* Interactive Dual-Trace RX/TX Bandwidth Chart */}
          <div className="mt-3">
            <InteractiveChart
              values={history.rxKbps}
              secondaryValues={history.txKbps}
              stroke="#38BDF8"
              secondaryStroke="#8494AA"
              min={0}
              height={64}
              hoveredIndex={netHoverIdx}
              onHoverIndex={setNetHoverIdx}
              label="Interactive live download and upload KB/s history"
            />
          </div>

          {/* Quota Progress Rail */}
          <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                quotaOver ? 'bg-[#FB7185]' : 'bg-[#34D399]'
              }`}
              style={{ width: `${quotaPct}%` }}
            />
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-[11.5px] text-[#94A3B8]">
          <span className="font-mono tabular-num">
            <span className="font-sans text-[#8494AA]">Today </span>
            <span className="text-[#F1F5F9]">{quota.usedTodayMb.toLocaleString()} MB</span>
          </span>
          <span className="font-mono tabular-num">
            <span className="font-sans text-[#8494AA]">Budget </span>
            <span className="text-[#F1F5F9]">{quota.dailyBudgetRemainingGb.toFixed(2)} GB/d</span>
          </span>
        </div>
      </div>

      {/* Pane 3 (4 cols): Stacked Seamless Guard Strips (Total Data Saved + NVMe C: Health) */}
      <div className="xl:col-span-4 flex flex-col divide-y divide-white/[0.065]">
        {/* Top Half: Total Data Saved (DNS Sinkhole + MV3) */}
        <div className="flex flex-1 flex-col justify-between px-5 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[12px] font-medium text-[#94A3B8]">
              Total Data Saved
            </h2>
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="dns-sinkhole-toggle"
                className="text-[11px] text-[#8494AA] hover:text-[#94A3B8] cursor-pointer select-none whitespace-nowrap transition-colors"
              >
                DNS Sinkhole
              </label>
              <ToggleSwitch
                id="dns-sinkhole-toggle"
                checked={dns.enabled}
                disabled={dnsToggleBusy}
                onChange={onToggleDns}
                accent="emerald"
                label="Toggle DNS Sinkhole"
              />
            </div>
          </div>

          <div className="mt-2 flex items-baseline justify-between gap-3">
            <div className="font-mono text-[21px] font-semibold tracking-tight text-[#F1F5F9] tabular-num leading-none">
              {dns.totalSavedMb.toLocaleString()}
              <span className="text-[12px] font-normal text-[#34D399]"> MB</span>
            </div>
            <span className="font-mono text-[11px] text-[#8494AA] tabular-num whitespace-nowrap">
              {dns.blockedQueries.toLocaleString()} blocked · {dns.cachedHits.toLocaleString()} cache
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <div
              className="flex h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.06] gap-[1px]"
              title={`DNS Sinkhole ${dns.dnsSavedMb} MB · MV3 Browser ${dns.mv3SavedMb} MB`}
            >
              <div
                className="h-full bg-[#34D399] transition-[width] duration-300"
                style={{ width: `${dnsSharePct}%` }}
              />
              <div
                className="h-full bg-[#38BDF8]/65 transition-[width] duration-300"
                style={{ width: `${mv3SharePct}%` }}
              />
            </div>
            <span className="font-mono text-[11px] text-[#94A3B8] tabular-num whitespace-nowrap">
              MV3 {dns.mv3SavedMb} MB · {dns.mv3BlockedElements.toLocaleString()} el
            </span>
          </div>
        </div>

        {/* Bottom Half: NVMe C: Health & Cache Guard */}
        <div className="flex flex-1 flex-col justify-between px-5 py-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[12px] font-medium text-[#94A3B8]">
              NVMe {disk.drive} Health
            </h2>
            <button
              type="button"
              disabled={cleaningTemp}
              onClick={onCleanTemp}
              className="inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[11.5px] font-medium text-[#94A3B8] bg-white/[0.04] hover:bg-white/[0.08] hover:text-[#F1F5F9] transition-colors duration-150 whitespace-nowrap disabled:opacity-40 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              {cleaningTemp ? 'Cleaning…' : 'Clean Temp'}
            </button>
          </div>

          <div className="mt-2 flex items-baseline justify-between gap-3">
            <div className="font-mono text-[20px] font-semibold tracking-tight text-[#F1F5F9] tabular-num leading-none">
              {disk.freeGb.toFixed(1)}
              <span className="text-[12px] font-normal text-[#8494AA]"> GB free</span>
            </div>
            <span
              className={`font-mono text-[11.5px] font-medium tabular-num ${
                diskCritical ? 'text-[#FB7185]' : 'text-[#94A3B8]'
              }`}
            >
              {disk.freePercent.toFixed(1)}% free
            </span>
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  diskCritical ? 'bg-[#FB7185]' : 'bg-[#A78BFA]'
                }`}
                style={{ width: `${diskUsedPct}%` }}
              />
            </div>
            {diskCritical ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#FB7185] whitespace-nowrap">
                <AlertCircle className="h-3 w-3 shrink-0" aria-hidden="true" />
                SLC Cache Warning
              </span>
            ) : (
              <span className="font-mono text-[11px] text-[#94A3B8] tabular-num whitespace-nowrap">
                {disk.lastCleanedMb !== null
                  ? `+${disk.lastCleanedMb.toLocaleString()} MB freed`
                  : 'SLC Healthy'}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
