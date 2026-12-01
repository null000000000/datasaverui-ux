import React from 'react';
import {
  Activity,
  Command,
  Globe,
  Puzzle,
  SlidersHorizontal,
} from 'lucide-react';
import type { AutoDetectedContext, OperatingMode } from '../types';

export type ActiveView = 'monitor' | 'dns' | 'mv3';

interface SidebarRailProps {
  version: string | null;
  daemonOnline: boolean;
  loading: boolean;
  context: AutoDetectedContext | null;
  activeProcessName: string | null;
  mode: OperatingMode | null;
  activeView: ActiveView;
  modeBusy: boolean;
  hogCount: number;
  onSelectView: (view: ActiveView) => void;
  onChangeMode: (mode: OperatingMode) => void;
  onOpenCommandPalette: () => void;
  onOpenQuotaDrawer: () => void;
}

const MODE_OPTIONS: Array<{
  id: OperatingMode;
  label: string;
  hint: string;
  dotColor: string;
}> = [
  {
    id: 'balanced',
    label: 'Balanced',
    hint: 'Standard policy',
    dotColor: 'bg-[#F1F5F9]',
  },
  {
    id: 'quota_survival',
    label: 'Quota Survival',
    hint: '360p cap · strict DNS',
    dotColor: 'bg-[#34D399]',
  },
  {
    id: 'dev_focus',
    label: 'Dev Focus',
    hint: 'Protect IDE · EcoQoS',
    dotColor: 'bg-[#38BDF8]',
  },
];

export const SidebarRail: React.FC<SidebarRailProps> = ({
  version,
  daemonOnline,
  loading,
  context,
  activeProcessName,
  mode,
  activeView,
  modeBusy,
  hogCount,
  onSelectView,
  onChangeMode,
  onOpenCommandPalette,
  onOpenQuotaDrawer,
}) => {
  const navItems: Array<{
    id: ActiveView;
    label: string;
    icon: React.ReactNode;
    badge?: string;
  }> = [
    {
      id: 'monitor',
      label: 'Monitor',
      icon: <Activity className="h-3.5 w-3.5" aria-hidden="true" />,
      badge: hogCount > 0 ? String(hogCount) : undefined,
    },
    {
      id: 'dns',
      label: 'DNS & Rules',
      icon: <Globe className="h-3.5 w-3.5" aria-hidden="true" />,
    },
    {
      id: 'mv3',
      label: 'MV3 Extension',
      icon: <Puzzle className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  return (
    <aside className="hidden lg:flex w-[220px] shrink-0 flex-col justify-between border-r border-white/[0.065] bg-[#07090E] select-none">
      <div>
        {/* Seamless Brand & Live Daemon Connection Header */}
        <div className="px-4 py-3.5 border-b border-white/[0.065]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <svg
                width="18"
                height="18"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect
                  x="1"
                  y="1"
                  width="18"
                  height="18"
                  rx="4"
                  fill="#0D111A"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1.2"
                />
                <path
                  d="M5.5 13V7L10 9.5L14.5 7V13"
                  stroke="#F1F5F9"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="10" cy="13.5" r="1.4" fill="#38BDF8" />
              </svg>
              <span className="font-display text-[13.5px] font-semibold tracking-tight text-[#F1F5F9] whitespace-nowrap">
                DataSaver
              </span>
              {version && (
                <span className="font-mono text-[10.5px] text-[#8494AA] tabular-num">
                  v{version}
                </span>
              )}
            </div>
          </div>

          <div className="mt-3 space-y-1.5 text-[11.5px]">
            <div className="flex items-center justify-between">
              <span className="text-[#8494AA]">Daemon</span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    loading
                      ? 'bg-[#38BDF8] animate-pulse'
                      : daemonOnline
                      ? 'bg-[#34D399]'
                      : 'bg-[#FB7185]'
                  }`}
                  aria-hidden="true"
                />
                <span
                  className={
                    loading
                      ? 'text-[#94A3B8]'
                      : daemonOnline
                      ? 'text-[#94A3B8]'
                      : 'text-[#FB7185] font-medium'
                  }
                >
                  {loading ? 'Connecting…' : daemonOnline ? 'Online' : 'Offline'}
                </span>
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[#8494AA]">Context</span>
              <span
                className="font-mono text-[11px] text-[#F1F5F9] truncate max-w-[120px]"
                title={activeProcessName ? `Active window: ${activeProcessName}` : undefined}
              >
                {context ?? '—'}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation (Tonal shift only, no bordered box clutter) */}
        <nav className="px-2 py-3 space-y-0.5" aria-label="Workspace sections">
          {navItems.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[12.5px] font-medium transition-colors duration-150 cursor-pointer ${
                  active
                    ? 'bg-[#111722] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:bg-white/[0.03] hover:text-[#F1F5F9]'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <span className={active ? 'text-[#F1F5F9]' : 'text-[#8494AA]'}>
                    {item.icon}
                  </span>
                  {item.label}
                </span>
                {item.badge && (
                  <span className="font-mono text-[10.5px] font-medium text-[#FB7185] tabular-num">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenQuotaDrawer}
            className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[12.5px] font-medium text-[#94A3B8] hover:bg-white/[0.03] hover:text-[#F1F5F9] transition-colors duration-150 cursor-pointer"
          >
            <span className="flex items-center gap-2.5 whitespace-nowrap">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#8494AA]" aria-hidden="true" />
              Quota Budget
            </span>
            <kbd className="desktop-kbd">B</kbd>
          </button>
        </nav>

        {/* Operating Mode 3-State Selector */}
        <div className="px-2 py-3 border-t border-white/[0.065]">
          <div className="px-2.5 pb-2 text-[11px] font-medium text-[#8494AA]">
            Operating Mode
          </div>
          <div role="radiogroup" aria-label="Operating Mode" className="space-y-0.5">
            {MODE_OPTIONS.map((opt) => {
              const selected = mode === opt.id;
              const disabled = modeBusy || !daemonOnline || mode === null;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  onClick={() => onChangeMode(opt.id)}
                  className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left transition-colors duration-150 ${
                    disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    selected
                      ? 'bg-[#111722] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-[12.5px] font-medium leading-tight ${
                        selected ? 'text-[#F1F5F9]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {opt.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8494AA] truncate">
                      {opt.hint}
                    </div>
                  </div>
                  <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 transition-opacity ${
                      selected ? `${opt.dotColor} opacity-100` : 'bg-white/20 opacity-0'
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Quiet Command Palette Trigger */}
      <div className="p-2.5 border-t border-white/[0.065]">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[12px] text-[#94A3B8] hover:bg-white/[0.04] hover:text-[#F1F5F9] transition-colors duration-150 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Command className="h-3.5 w-3.5 text-[#8494AA]" aria-hidden="true" />
            Commands
          </span>
          <span className="flex items-center gap-1">
            <kbd className="desktop-kbd">Ctrl</kbd>
            <kbd className="desktop-kbd">K</kbd>
          </span>
        </button>
      </div>
    </aside>
  );
};
