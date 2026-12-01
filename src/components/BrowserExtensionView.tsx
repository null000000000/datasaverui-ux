import React from 'react';
import { ArrowUpRight, Shield } from 'lucide-react';
import type { Mv3ExtensionState, OperatingMode, VideoQualityCap } from '../types';
import { ToggleSwitch } from './ToggleSwitch';

interface Mv3CompanionCardProps {
  mv3: Mv3ExtensionState;
  daemonOnline: boolean;
  busy: boolean;
  onUpdateMv3: (payload: {
    saveDataHeader?: boolean;
    blockAutoplay?: boolean;
    videoQualityCap?: VideoQualityCap;
  }) => void;
  onOpenDashboard: () => void;
}

export const Mv3CompanionCard: React.FC<Mv3CompanionCardProps> = ({
  mv3,
  daemonOnline,
  busy,
  onUpdateMv3,
  onOpenDashboard,
}) => {
  const connected = daemonOnline && mv3.connected;

  return (
    <div className="oled-elevated w-[280px] rounded-lg bg-[#07090E] p-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.065] pb-3">
        <div className="flex items-center gap-1.5">
          <Shield className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
          <span className="font-display text-[13px] font-semibold text-[#F1F5F9]">
            DataSaver MV3
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] whitespace-nowrap">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              connected ? 'bg-[#34D399]' : 'bg-[#FB7185]'
            }`}
            aria-hidden="true"
          />
          <span className={connected ? 'text-[#34D399]' : 'text-[#FB7185]'}>
            {connected ? 'Daemon Connected' : 'Offline'}
          </span>
        </div>
      </div>

      {/* Stat Readout */}
      <div className="mt-3 rounded-md bg-[#0D111A] px-3 py-2.5 border border-white/[0.065]">
        <div className="text-[11px] text-[#94A3B8]">
          Estimated Browser Quota Saved
        </div>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="font-mono text-[22px] font-semibold text-[#F1F5F9] tabular-num">
            {mv3.estimatedSavedMb.toLocaleString()}
            <span className="text-[12px] font-normal text-[#34D399]"> MB</span>
          </span>
          <span className="font-mono text-[11px] text-[#8494AA] tabular-num">
            {mv3.blockedElementsToday.toLocaleString()} el
          </span>
        </div>
      </div>

      {/* 3 Interactive Controls */}
      <div className="mt-3.5 divide-y divide-white/[0.065]">
        <div className="flex items-center justify-between gap-3 py-2.5">
          <label
            htmlFor="mv3-save-data"
            className="text-[12px] font-medium text-[#F1F5F9] cursor-pointer"
          >
            Save-Data HTTP Header
          </label>
          <ToggleSwitch
            id="mv3-save-data"
            checked={mv3.saveDataHeader}
            disabled={busy}
            onChange={(next) => onUpdateMv3({ saveDataHeader: next })}
            accent="emerald"
            label="Toggle Save-Data HTTP Header"
          />
        </div>

        <div className="flex items-center justify-between gap-3 py-2.5">
          <label
            htmlFor="mv3-autoplay"
            className="text-[12px] font-medium text-[#F1F5F9] cursor-pointer"
          >
            Block Feed Autoplay
          </label>
          <ToggleSwitch
            id="mv3-autoplay"
            checked={mv3.blockAutoplay}
            disabled={busy}
            onChange={(next) => onUpdateMv3({ blockAutoplay: next })}
            accent="emerald"
            label="Toggle Block Feed Autoplay"
          />
        </div>

        <div className="py-2.5">
          <label
            htmlFor="mv3-video-cap"
            className="block text-[12px] font-medium text-[#F1F5F9]"
          >
            Video Quality Cap
          </label>
          <select
            id="mv3-video-cap"
            disabled={busy}
            value={mv3.videoQualityCap}
            onChange={(e) =>
              onUpdateMv3({ videoQualityCap: e.target.value as VideoQualityCap })
            }
            className="mt-1.5 h-8 w-full rounded-md border border-[#1E293B] bg-[#0D111A] px-2.5 text-[12px] text-[#F1F5F9] focus:border-[#38BDF8] focus:outline-none cursor-pointer"
          >
            <option value="360p">360p Survival</option>
            <option value="480p">480p Balanced</option>
            <option value="720p">720p HD Light</option>
          </select>
        </div>
      </div>

      {/* Primary CTA */}
      <button
        type="button"
        onClick={onOpenDashboard}
        className="mt-3.5 flex w-full items-center justify-center gap-1.5 rounded-md bg-[#38BDF8] px-3 py-2 text-[12px] font-semibold text-[#07090E] hover:bg-[#38BDF8]/90 transition-colors duration-150 cursor-pointer"
      >
        Open DataSaver Dashboard
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
};

interface BrowserExtensionViewProps extends Mv3CompanionCardProps {
  mode: OperatingMode;
}

export const BrowserExtensionView: React.FC<BrowserExtensionViewProps> = ({
  mv3,
  daemonOnline,
  mode,
  busy,
  onUpdateMv3,
  onOpenDashboard,
}) => {
  return (
    <section
      aria-label="Browser Extension Companion"
      className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.065]"
    >
      {/* Left 5 cols: Production MV3 Companion Control Card */}
      <div className="lg:col-span-5 flex flex-col items-center justify-center bg-[#0D111A]/35 p-8">
        <Mv3CompanionCard
          mv3={mv3}
          daemonOnline={daemonOnline}
          busy={busy}
          onUpdateMv3={onUpdateMv3}
          onOpenDashboard={onOpenDashboard}
        />
      </div>

      {/* Right 7 cols: Live Companion Sync Ledger */}
      <div className="lg:col-span-7 bg-[#07090E] px-6 py-5">
        <div className="border-b border-white/[0.065] pb-4">
          <h2 className="text-[14px] font-semibold text-[#F1F5F9] tracking-tight">
            Browser Extension Sync
          </h2>
          <p className="mt-1 text-[12px] text-[#8494AA]">
            Extension policies synchronize directly with the desktop daemon and contribute to Total Data Saved.
          </p>
        </div>

        <dl className="mt-2 divide-y divide-white/[0.05] text-[12.5px]">
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-[#94A3B8]">Active Operating Mode</dt>
            <dd className="font-mono text-[12px] text-[#F1F5F9]">
              {mode === 'quota_survival'
                ? 'Quota Survival (forces 360p cap)'
                : mode === 'dev_focus'
                ? 'Dev Focus'
                : 'Balanced'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-[#94A3B8]">Save-Data Request Header</dt>
            <dd
              className={`font-mono text-[12px] ${
                mv3.saveDataHeader ? 'text-[#34D399]' : 'text-[#8494AA]'
              }`}
            >
              {mv3.saveDataHeader ? 'Save-Data: on' : 'Disabled'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-[#94A3B8]">Feed Media Autoplay Guard</dt>
            <dd
              className={`font-mono text-[12px] ${
                mv3.blockAutoplay ? 'text-[#34D399]' : 'text-[#8494AA]'
              }`}
            >
              {mv3.blockAutoplay ? 'Blocking autoplay videos' : 'Allowed'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-[#94A3B8]">Streaming Bitrate Cap</dt>
            <dd className="font-mono text-[12px] text-[#F1F5F9]">
              {mv3.videoQualityCap === '360p'
                ? '360p Survival (~0.3 GB/hr)'
                : mv3.videoQualityCap === '480p'
                ? '480p Balanced (~0.6 GB/hr)'
                : '720p HD Light (~1.2 GB/hr)'}
            </dd>
          </div>
          <div className="flex items-center justify-between py-3.5">
            <dt className="text-[#94A3B8]">Blocked Page Elements</dt>
            <dd className="font-mono text-[12px] text-[#F1F5F9] tabular-num">
              {mv3.blockedElementsToday.toLocaleString()} elements
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
};
