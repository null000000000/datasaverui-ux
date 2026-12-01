import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  CornerDownLeft,
  Globe,
  Puzzle,
  Scissors,
  Search,
  Shield,
  SlidersHorizontal,
  Trash2,
  Zap,
} from 'lucide-react';
import type { DaemonSnapshot, OperatingMode } from '../types';
import type { ActiveView } from './SidebarRail';

interface CommandAction {
  id: string;
  group: 'Modes' | 'Quick Actions' | 'Silent Hogs' | 'Navigation';
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  snapshot: DaemonSnapshot | null;
  onClose: () => void;
  onSelectView: (view: ActiveView) => void;
  onChangeMode: (mode: OperatingMode) => void;
  onToggleAutoTrim: (enabled: boolean) => void;
  onToggleDns: (enabled: boolean) => void;
  onCleanTemp: () => void;
  onOpenQuotaDrawer: () => void;
  onTrimProcess: (pid: number) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  snapshot,
  onClose,
  onSelectView,
  onChangeMode,
  onToggleAutoTrim,
  onToggleDns,
  onCleanTemp,
  onOpenQuotaDrawer,
  onTrimProcess,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = useMemo<CommandAction[]>(() => {
    const list: CommandAction[] = [];

    if (snapshot) {
      list.push(
        {
          id: 'mode-balanced',
          group: 'Modes',
          label: 'Switch Mode: Balanced',
          hint: snapshot.mode === 'balanced' ? 'Active' : 'Standard policy',
          icon: <Zap className="h-3.5 w-3.5 text-[#94A3B8]" />,
          run: () => onChangeMode('balanced'),
        },
        {
          id: 'mode-survival',
          group: 'Modes',
          label: 'Switch Mode: Quota Survival',
          hint: snapshot.mode === 'quota_survival' ? 'Active' : '360p cap · strict DNS',
          icon: <Zap className="h-3.5 w-3.5 text-[#34D399]" />,
          run: () => onChangeMode('quota_survival'),
        },
        {
          id: 'mode-dev',
          group: 'Modes',
          label: 'Switch Mode: Dev Focus',
          hint: snapshot.mode === 'dev_focus' ? 'Active' : 'Protect IDE · EcoQoS',
          icon: <Zap className="h-3.5 w-3.5 text-[#38BDF8]" />,
          run: () => onChangeMode('dev_focus'),
        },
        {
          id: 'action-clean-temp',
          group: 'Quick Actions',
          label: 'Clean Windows Temp & Cache',
          hint: 'Reclaim disk cache',
          icon: <Trash2 className="h-3.5 w-3.5 text-[#A78BFA]" />,
          run: () => onCleanTemp(),
        },
        {
          id: 'action-auto-trim',
          group: 'Quick Actions',
          label: snapshot.ram.autoTrim ? 'Disable RAM Auto-Trim' : 'Enable RAM Auto-Trim',
          hint: snapshot.ram.autoTrim ? 'Currently ON' : 'Currently OFF',
          icon: <Scissors className="h-3.5 w-3.5 text-[#38BDF8]" />,
          run: () => onToggleAutoTrim(!snapshot.ram.autoTrim),
        },
        {
          id: 'action-dns-toggle',
          group: 'Quick Actions',
          label: snapshot.dns.enabled ? 'Pause DNS Sinkhole' : 'Enable DNS Sinkhole',
          hint: snapshot.dns.enabled ? 'Currently ON' : 'Currently OFF',
          icon: <Shield className="h-3.5 w-3.5 text-[#34D399]" />,
          run: () => onToggleDns(!snapshot.dns.enabled),
        },
        {
          id: 'action-quota-drawer',
          group: 'Quick Actions',
          label: 'Edit Monthly Quota Budget',
          hint: `${snapshot.quota.monthlyQuotaGb} GB/mo`,
          icon: <SlidersHorizontal className="h-3.5 w-3.5 text-[#34D399]" />,
          run: () => onOpenQuotaDrawer(),
        }
      );
    }

    if (snapshot?.silentHogs.length) {
      for (const hog of snapshot.silentHogs) {
        list.push({
          id: `hog-trim-${hog.pid}`,
          group: 'Silent Hogs',
          label: `Trim ${hog.name}`,
          hint: `${hog.ramMb.toLocaleString()} MB · PID ${hog.pid}`,
          icon: <Scissors className="h-3.5 w-3.5 text-[#FB7185]" />,
          run: () => onTrimProcess(hog.pid),
        });
      }
    }

    list.push(
      {
        id: 'nav-monitor',
        group: 'Navigation',
        label: 'Go to Monitor',
        hint: 'Telemetry & Live Processes',
        icon: <Activity className="h-3.5 w-3.5 text-[#94A3B8]" />,
        run: () => onSelectView('monitor'),
      },
      {
        id: 'nav-dns',
        group: 'Navigation',
        label: 'Go to DNS & Rules',
        hint: 'Blocklist & Live Feed',
        icon: <Globe className="h-3.5 w-3.5 text-[#94A3B8]" />,
        run: () => onSelectView('dns'),
      },
      {
        id: 'nav-mv3',
        group: 'Navigation',
        label: 'Go to Browser Extension',
        hint: 'MV3 Companion controls',
        icon: <Puzzle className="h-3.5 w-3.5 text-[#94A3B8]" />,
        run: () => onSelectView('mv3'),
      }
    );

    return list;
  }, [
    snapshot,
    onChangeMode,
    onCleanTemp,
    onToggleAutoTrim,
    onToggleDns,
    onOpenQuotaDrawer,
    onTrimProcess,
    onSelectView,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.group.toLowerCase().includes(q) ||
        (a.hint && a.hint.toLowerCase().includes(q))
    );
  }, [actions, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[activeIndex]) {
        e.preventDefault();
        filtered[activeIndex].run();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, filtered, activeIndex, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 px-4 pt-[14vh] backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="oled-elevated w-full max-w-[520px] overflow-hidden rounded-lg">
        <div className="flex items-center gap-2.5 border-b border-white/[0.065] px-3.5 py-3">
          <Search className="h-4 w-4 text-[#8494AA] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, mode, or hog to trim…"
            className="w-full bg-transparent text-[13.5px] text-[#F1F5F9] placeholder-[#8494AA] focus:outline-none"
          />
          <kbd className="desktop-kbd shrink-0">Esc</kbd>
        </div>

        <div className="max-h-[340px] overflow-y-auto p-1.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-[12.5px] text-[#8494AA]">
              No matching commands.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isSelected = idx === activeIndex;
              const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
              const showGroup = item.group !== prevGroup;

              return (
                <React.Fragment key={item.id}>
                  {showGroup && (
                    <div className="px-2.5 pt-2 pb-1 text-[10.5px] font-medium text-[#8494AA]">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      item.run();
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left text-[12.5px] transition-colors duration-100 cursor-pointer ${
                      isSelected
                        ? 'bg-white/[0.07] text-[#F1F5F9]'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className="shrink-0">{item.icon}</span>
                      <span className="truncate font-medium">{item.label}</span>
                    </span>
                    {item.hint && (
                      <span className="font-mono text-[11px] text-[#8494AA] shrink-0">
                        {item.hint}
                      </span>
                    )}
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.065] bg-[#07090E]/70 px-3.5 py-2 text-[11px] text-[#8494AA]">
          <span className="flex items-center gap-2">
            <kbd className="desktop-kbd">↑</kbd>
            <kbd className="desktop-kbd">↓</kbd>
            <span>Navigate</span>
          </span>
          <span className="flex items-center gap-1.5">
            <CornerDownLeft className="h-3 w-3" aria-hidden="true" />
            <span>Execute</span>
          </span>
        </div>
      </div>
    </div>
  );
};
