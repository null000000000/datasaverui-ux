import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpDown, Leaf, Lock, Play, Scissors, Search, Snowflake } from 'lucide-react';
import type { ProcessEntry } from '../types';

type FilterKind = 'all' | 'hogs' | 'eco' | 'frozen' | 'protected';
type SortField = 'ramMb' | 'cpuPercent' | 'name';

interface ProcessTableProps {
  processes: ProcessEntry[];
  loading: boolean;
  error: string | null;
  busyPid: number | null;
  hotkeysDisabled: boolean;
  onRetry?: () => void;
  onTrim: (pid: number) => void;
  onToggleEcoQos: (proc: ProcessEntry) => void;
  onRequestFreeze: (proc: ProcessEntry) => void;
  onResume: (pid: number) => void;
}

const FILTERS: Array<{ id: FilterKind; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'hogs', label: 'Hogs' },
  { id: 'eco', label: 'EcoQoS' },
  { id: 'frozen', label: 'Frozen' },
  { id: 'protected', label: 'Protected' },
];

export const ProcessTable: React.FC<ProcessTableProps> = ({
  processes,
  loading,
  error,
  busyPid,
  hotkeysDisabled,
  onRetry,
  onTrim,
  onToggleEcoQos,
  onRequestFreeze,
  onResume,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterKind>('all');
  const [sortBy, setSortBy] = useState<SortField>('ramMb');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedPid, setSelectedPid] = useState<number | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortBy(field);
      setSortAsc(field === 'name');
    }
  };

  const maxRamMb = useMemo(
    () => Math.max(500, ...processes.map((p) => p.ramMb)),
    [processes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return processes
      .filter((p) => {
        if (filter === 'hogs') {
          return !p.isProtected && !p.isActive && !p.isFrozen && (p.ramMb > 500 || p.netKbps > 350);
        }
        if (filter === 'eco') return p.isEcoQos;
        if (filter === 'frozen') return p.isFrozen;
        if (filter === 'protected') return p.isProtected;
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || String(p.pid).includes(q);
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1;
        if (sortBy === 'name') return a.name.localeCompare(b.name) * dir;
        return (a[sortBy] - b[sortBy]) * dir;
      });
  }, [processes, filter, query, sortBy, sortAsc]);

  useEffect(() => {
    if (filtered.length === 0) {
      setSelectedPid(null);
      return;
    }
    if (selectedPid === null || !filtered.some((p) => p.pid === selectedPid)) {
      setSelectedPid(filtered[0].pid);
    }
  }, [filtered, selectedPid]);

  const selectedProc = useMemo(
    () => filtered.find((p) => p.pid === selectedPid) ?? null,
    [filtered, selectedPid]
  );

  // Full desktop keyboard controls
  useEffect(() => {
    if (hotkeysDisabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (e.key === '/' && !isTyping && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }

      if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;
      if (filtered.length === 0) return;

      const currentIdx = filtered.findIndex((p) => p.pid === selectedPid);

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        const nextIdx = currentIdx < 0 ? 0 : Math.min(filtered.length - 1, currentIdx + 1);
        setSelectedPid(filtered[nextIdx].pid);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        const prevIdx = currentIdx <= 0 ? 0 : currentIdx - 1;
        setSelectedPid(filtered[prevIdx].pid);
      } else if (selectedProc && !selectedProc.isProtected && busyPid !== selectedProc.pid) {
        const lower = e.key.toLowerCase();
        if (lower === 't') {
          e.preventDefault();
          onTrim(selectedProc.pid);
        } else if (lower === 'e' && !selectedProc.isFrozen) {
          e.preventDefault();
          onToggleEcoQos(selectedProc);
        } else if (lower === 'f' && !selectedProc.isFrozen) {
          e.preventDefault();
          onRequestFreeze(selectedProc);
        } else if (lower === 'r' && selectedProc.isFrozen) {
          e.preventDefault();
          onResume(selectedProc.pid);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    hotkeysDisabled,
    filtered,
    selectedPid,
    selectedProc,
    busyPid,
    onTrim,
    onToggleEcoQos,
    onRequestFreeze,
    onResume,
  ]);

  const renderStatus = (p: ProcessEntry) => {
    switch (p.status) {
      case 'Active':
        return (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#F1F5F9]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" aria-hidden="true" />
            Active
          </span>
        );
      case 'Frozen':
        return (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#A78BFA]">
            <Snowflake className="h-3 w-3" aria-hidden="true" />
            Frozen
          </span>
        );
      case 'EcoQoS':
        return (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#34D399]">
            <Leaf className="h-3 w-3" aria-hidden="true" />
            EcoQoS
          </span>
        );
      case 'Protected':
        return (
          <span className="inline-flex items-center gap-1.5 text-[12px] text-[#8494AA]">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Protected
          </span>
        );
      default:
        return <span className="text-[12px] text-[#8494AA]">Background</span>;
    }
  };

  return (
    <section
      aria-label="Live Process Control"
      className="flex flex-1 min-h-0 flex-col bg-[#07090E]"
    >
      {/* Seamless Edge-to-Edge Process Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.065] px-5 py-2.5 shrink-0">
        <div className="flex items-center gap-4">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[13px] font-semibold text-[#F1F5F9] tracking-tight">
              Processes
            </h2>
            <span className="font-mono text-[11px] text-[#8494AA] tabular-num">
              {filtered.length}/{processes.length}
            </span>
          </div>

          {/* Clean Borderless Tab Filters */}
          <div
            role="group"
            aria-label="Process status filter"
            className="flex items-center gap-1"
          >
            {FILTERS.map((f) => {
              const active = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`px-2 py-0.5 text-[11.5px] font-medium rounded whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#111722] text-[#F1F5F9]'
                      : 'text-[#8494AA] hover:text-[#94A3B8]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Minimal Search Input */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8494AA]"
            aria-hidden="true"
          />
          <input
            ref={searchRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setQuery('');
                searchRef.current?.blur();
              }
            }}
            placeholder="Filter process or PID"
            aria-label="Filter processes by name or PID"
            className="h-7 w-52 rounded-md border border-[#1E293B] bg-[#0D111A] pl-8 pr-7 text-[12px] text-[#F1F5F9] placeholder-[#8494AA] focus:border-[#38BDF8]/60 focus:outline-none transition-colors"
          />
          {!query && (
            <kbd className="desktop-kbd pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2">
              /
            </kbd>
          )}
        </div>
      </div>

      {/* Full-Bleed Sticky-Header Scrollable Table */}
      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-[#07090E]/95 backdrop-blur-sm">
            <tr className="border-b border-white/[0.065] text-[11px] font-medium text-[#8494AA]">
              <th className="py-2 pl-5 pr-3 font-medium">
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className="inline-flex items-center gap-1 hover:text-[#F1F5F9] transition-colors cursor-pointer"
                >
                  Process
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="py-2 px-3 text-right font-medium w-20">PID</th>
              <th className="py-2 px-3 text-right font-medium w-44">
                <button
                  type="button"
                  onClick={() => toggleSort('ramMb')}
                  className="inline-flex items-center justify-end gap-1 hover:text-[#F1F5F9] transition-colors cursor-pointer"
                >
                  Memory
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="py-2 px-3 text-right font-medium w-20">
                <button
                  type="button"
                  onClick={() => toggleSort('cpuPercent')}
                  className="inline-flex items-center justify-end gap-1 hover:text-[#F1F5F9] transition-colors cursor-pointer"
                >
                  CPU
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                </button>
              </th>
              <th className="py-2 px-3 font-medium w-28">State</th>
              <th className="py-2 pl-3 pr-5 text-right font-medium w-[220px]">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-white/[0.045] text-[12.5px]">
            {loading && processes.length === 0 ? (
              Array.from({ length: 10 }).map((_, idx) => (
                <tr key={idx} className="h-[38px]">
                  <td className="pl-5 pr-3 py-2">
                    <div className="h-3 w-32 rounded bg-white/[0.05]" />
                  </td>
                  <td className="px-3 py-2">
                    <div className="ml-auto h-3 w-10 rounded bg-white/[0.05]" />
                  </td>
                  <td className="px-3 py-2">
                    <div className="ml-auto h-3 w-24 rounded bg-white/[0.05]" />
                  </td>
                  <td className="px-3 py-2">
                    <div className="ml-auto h-3 w-10 rounded bg-white/[0.05]" />
                  </td>
                  <td className="px-3 py-2">
                    <div className="h-3 w-16 rounded bg-white/[0.05]" />
                  </td>
                  <td className="pl-3 pr-5 py-2" />
                </tr>
              ))
            ) : error && processes.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center px-6">
                  <p className="text-[12.5px] font-medium text-[#F1F5F9]">
                    Process telemetry unavailable
                  </p>
                  <p className="mt-1 text-[12px] text-[#8494AA]">
                    {error}
                  </p>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-3 text-[12px] font-medium text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      Retry connection
                    </button>
                  )}
                </td>
              </tr>
            ) : processes.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center px-6">
                  <p className="text-[12.5px] text-[#94A3B8]">
                    No active processes reported by the daemon.
                  </p>
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center">
                  <p className="text-[12.5px] text-[#94A3B8]">
                    No processes match the current filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setFilter('all');
                    }}
                    className="mt-2.5 text-[12px] font-medium text-[#38BDF8] hover:underline cursor-pointer"
                  >
                    Reset filters
                  </button>
                </td>
              </tr>
            ) : (
              filtered.map((proc) => {
                const isHog =
                  !proc.isProtected &&
                  !proc.isActive &&
                  !proc.isFrozen &&
                  (proc.ramMb > 500 || proc.netKbps > 350);
                const isSelected = proc.pid === selectedPid;
                const rowBusy = busyPid === proc.pid;
                const ramBarPct = Math.max(3, Math.round((proc.ramMb / maxRamMb) * 100));

                return (
                  <tr
                    key={proc.pid}
                    onClick={() => setSelectedPid(proc.pid)}
                    className={`group h-[38px] transition-colors duration-100 cursor-default ${
                      isSelected ? 'bg-[#111722]' : 'hover:bg-[#0D111A]'
                    }`}
                  >
                    <td className="py-1.5 pl-5 pr-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-[12.5px] font-medium text-[#F1F5F9] truncate">
                          {proc.name}
                        </span>
                        {proc.netKbps > 50 && !proc.isFrozen && (
                          <span className="font-mono text-[11px] text-[#8494AA] tabular-num shrink-0">
                            {proc.netKbps} KB/s
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-1.5 px-3 text-right font-mono text-[11.5px] text-[#8494AA] tabular-num">
                      {proc.pid}
                    </td>

                    <td className="py-1.5 px-3 text-right">
                      <div className="flex items-center justify-end gap-2.5">
                        <div className="hidden sm:block h-[2.5px] w-16 overflow-hidden rounded-full bg-white/[0.06]">
                          <div
                            className={`h-full rounded-full ${
                              isHog
                                ? 'bg-[#FB7185]'
                                : proc.isFrozen
                                ? 'bg-[#A78BFA]/70'
                                : 'bg-[#38BDF8]/75'
                            }`}
                            style={{ width: `${ramBarPct}%` }}
                          />
                        </div>
                        <span
                          className={`font-mono text-[12px] tabular-num w-16 text-right ${
                            isHog
                              ? 'text-[#FB7185] font-medium'
                              : 'text-[#F1F5F9]'
                          }`}
                        >
                          {proc.ramMb.toLocaleString()} MB
                        </span>
                      </div>
                    </td>

                    <td
                      className={`py-1.5 px-3 text-right font-mono text-[12px] tabular-num ${
                        proc.isFrozen ? 'text-[#A78BFA]' : 'text-[#94A3B8]'
                      }`}
                    >
                      {proc.cpuPercent.toFixed(1)}%
                    </td>

                    <td className="py-1.5 px-3 whitespace-nowrap">{renderStatus(proc)}</td>

                    {/* Whisper-quiet hover/selection revealed ghost actions (zero 60-button box clutter!) */}
                    <td className="py-1.5 pl-3 pr-5 text-right whitespace-nowrap">
                      {proc.isProtected ? (
                        <span className="text-[11px] text-[#8494AA] select-none">
                          System protected
                        </span>
                      ) : (
                        <div
                          className={`inline-flex items-center justify-end gap-2.5 transition-opacity duration-100 ${
                            isSelected || proc.isFrozen
                              ? 'opacity-100'
                              : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                          }`}
                        >
                          <button
                            type="button"
                            disabled={rowBusy}
                            onClick={(e) => {
                              e.stopPropagation();
                              onTrim(proc.pid);
                            }}
                            className="text-[11.5px] font-medium text-[#94A3B8] hover:text-[#38BDF8] transition-colors disabled:opacity-35 cursor-pointer"
                          >
                            Trim
                          </button>

                          {!proc.isFrozen && (
                            <>
                              <span className="h-2.5 w-px bg-white/10" aria-hidden="true" />
                              <button
                                type="button"
                                disabled={rowBusy}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleEcoQos(proc);
                                }}
                                className={`text-[11.5px] font-medium transition-colors disabled:opacity-35 cursor-pointer ${
                                  proc.isEcoQos
                                    ? 'text-[#34D399] hover:text-[#6EE7B7]'
                                    : 'text-[#94A3B8] hover:text-[#34D399]'
                                }`}
                              >
                                {proc.isEcoQos ? 'Normal' : 'EcoQoS'}
                              </button>
                            </>
                          )}

                          <span className="h-2.5 w-px bg-white/10" aria-hidden="true" />

                          {proc.isFrozen ? (
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={(e) => {
                                e.stopPropagation();
                                onResume(proc.pid);
                              }}
                              className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#A78BFA] hover:text-[#C4B5FD] transition-colors disabled:opacity-35 cursor-pointer"
                            >
                              <Play className="h-2.5 w-2.5" aria-hidden="true" />
                              Resume
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={rowBusy}
                              onClick={(e) => {
                                e.stopPropagation();
                                onRequestFreeze(proc);
                              }}
                              className="text-[11.5px] font-medium text-[#94A3B8] hover:text-[#A78BFA] transition-colors disabled:opacity-35 cursor-pointer"
                            >
                              Freeze
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Anchored Selected Process Action Bar (Single clean control bar instead of 60 boxed buttons) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.065] bg-[#0D111A]/85 px-5 py-2 shrink-0 text-[11.5px]">
        <div className="flex items-center gap-2.5 min-w-0">
          {selectedProc ? (
            <>
              <span className="font-mono font-medium text-[#F1F5F9] truncate">
                {selectedProc.name}
              </span>
              <span className="font-mono text-[#8494AA] tabular-num">
                PID {selectedProc.pid}
              </span>
              <span className="text-white/15" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-[#94A3B8] tabular-num">
                {selectedProc.ramMb.toLocaleString()} MB
              </span>
            </>
          ) : (
            <span className="text-[#8494AA]">Select a process to act</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedProc && !selectedProc.isProtected ? (
            <>
              <button
                type="button"
                disabled={busyPid === selectedProc.pid}
                onClick={() => onTrim(selectedProc.pid)}
                className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11.5px] font-medium text-[#F1F5F9] bg-white/[0.05] hover:bg-white/[0.09] transition-colors disabled:opacity-35 cursor-pointer"
              >
                <Scissors className="h-3 w-3 text-[#38BDF8]" aria-hidden="true" />
                <span>Trim</span>
                <kbd className="desktop-kbd">T</kbd>
              </button>

              <button
                type="button"
                disabled={busyPid === selectedProc.pid || selectedProc.isFrozen}
                onClick={() => onToggleEcoQos(selectedProc)}
                className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11.5px] font-medium text-[#F1F5F9] bg-white/[0.05] hover:bg-white/[0.09] transition-colors disabled:opacity-35 cursor-pointer"
              >
                <Leaf className="h-3 w-3 text-[#34D399]" aria-hidden="true" />
                <span>{selectedProc.isEcoQos ? 'Normal' : 'EcoQoS'}</span>
                <kbd className="desktop-kbd">E</kbd>
              </button>

              {selectedProc.isFrozen ? (
                <button
                  type="button"
                  disabled={busyPid === selectedProc.pid}
                  onClick={() => onResume(selectedProc.pid)}
                  className="inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11.5px] font-medium text-[#07090E] bg-[#A78BFA] hover:bg-[#A78BFA]/90 transition-colors disabled:opacity-35 cursor-pointer"
                >
                  <Play className="h-3 w-3" aria-hidden="true" />
                  <span>Resume</span>
                  <kbd className="ml-0.5 rounded bg-black/20 px-1 font-mono text-[10px] text-[#07090E]">
                    R
                  </kbd>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busyPid === selectedProc.pid}
                  onClick={() => onRequestFreeze(selectedProc)}
                  className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11.5px] font-medium text-[#F1F5F9] bg-white/[0.05] hover:bg-white/[0.09] transition-colors disabled:opacity-35 cursor-pointer"
                >
                  <Snowflake className="h-3 w-3 text-[#A78BFA]" aria-hidden="true" />
                  <span>Freeze</span>
                  <kbd className="desktop-kbd">F</kbd>
                </button>
              )}
            </>
          ) : (
            <span className="text-[11px] text-[#8494AA]">
              {selectedProc?.isProtected
                ? 'Protected Windows process — controls disabled'
                : 'Use ↑ / ↓ to select a row'}
            </span>
          )}
        </div>
      </div>
    </section>
  );
};
