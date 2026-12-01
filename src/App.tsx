import { useEffect, useMemo, useState } from 'react';
import { Command, SlidersHorizontal } from 'lucide-react';
import { BrowserExtensionView, Mv3CompanionCard } from './components/BrowserExtensionView';
import { CommandPalette } from './components/CommandPalette';
import { ConfigurationPanels } from './components/ConfigurationPanels';
import { FreezeConfirmModal, type FreezeTarget } from './components/FreezeConfirmModal';
import { ProcessTable } from './components/ProcessTable';
import { QuotaDrawer } from './components/QuotaDrawer';
import { SidebarRail, type ActiveView } from './components/SidebarRail';
import { SilentHogBanner } from './components/SilentHogBanner';
import { TelemetryBand } from './components/TelemetryBand';
import { ToastStack } from './components/ToastStack';
import { ViewStatePanel } from './components/ViewStatePanel';
import { useDaemonController } from './hooks/useDaemonController';
import { useToasts } from './hooks/useToasts';
import type { OperatingMode } from './types';

const MODE_LABELS: Record<OperatingMode, string> = {
  balanced: 'Balanced',
  quota_survival: 'Quota Survival',
  dev_focus: 'Dev Focus',
};

const MODE_IDS: OperatingMode[] = ['balanced', 'quota_survival', 'dev_focus'];

const VIEW_TITLES: Record<ActiveView, string> = {
  monitor: 'Monitor',
  dns: 'DNS & Rules',
  mv3: 'Browser Extension',
};

export default function App() {
  const isStandalonePopup = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('popup') === '1';
  }, []);

  const { toasts, pushToast, dismissToast } = useToasts();
  const {
    snapshot,
    loading,
    error,
    daemonOffline,
    daemonOnline,
    pollIntervalSeconds,
    pending,
    retry,
    actions,
  } = useDaemonController({ onNotify: pushToast });

  const [activeView, setActiveView] = useState<ActiveView>('monitor');
  const [quotaDrawerOpen, setQuotaDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [freezeTarget, setFreezeTarget] = useState<FreezeTarget | null>(null);

  // Global desktop shortcuts: Ctrl+K / Cmd+K (Command Palette) and B (Quota Budget Drawer)
  useEffect(() => {
    if (isStandalonePopup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuotaDrawerOpen(false);
        setFreezeTarget(null);
        setPaletteOpen((prev) => !prev);
        return;
      }

      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;

      if (
        !isTyping &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !paletteOpen &&
        !freezeTarget &&
        e.key.toLowerCase() === 'b'
      ) {
        e.preventDefault();
        setQuotaDrawerOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isStandalonePopup, paletteOpen, freezeTarget]);

  const handleConfirmFreeze = async (pid: number) => {
    const ok = await actions.freezeProcess(pid);
    if (ok) {
      setFreezeTarget(null);
    }
  };

  const modalOrDrawerOpen = paletteOpen || quotaDrawerOpen || freezeTarget !== null;

  // Standalone MV3 Extension Popup Mode (?popup=1)
  if (isStandalonePopup) {
    return (
      <div className="min-h-screen bg-[#07090E] flex items-center justify-center p-2">
        {snapshot ? (
          <Mv3CompanionCard
            mv3={snapshot.mv3}
            daemonOnline={daemonOnline}
            busy={pending.mv3}
            onUpdateMv3={actions.updateMv3Config}
            onOpenDashboard={() => {
              window.location.href = '/';
            }}
          />
        ) : (
          <div className="oled-elevated flex w-[280px] min-h-[340px] flex-col rounded-lg overflow-hidden bg-[#07090E]">
            <ViewStatePanel
              variant={loading ? 'loading' : 'error'}
              title={loading ? 'Connecting to DataSaver…' : 'Daemon Offline'}
              message={error}
              onRetry={retry}
              compact
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen lg:h-screen lg:overflow-hidden bg-[#07090E] text-[#F1F5F9]">
      {/* Slim Left Desktop Sidebar Rail */}
      <SidebarRail
        version={snapshot?.version ?? null}
        daemonOnline={daemonOnline}
        loading={loading}
        context={snapshot?.context ?? null}
        activeProcessName={snapshot?.activeProcessName ?? null}
        mode={snapshot?.mode ?? null}
        activeView={activeView}
        modeBusy={pending.mode}
        hogCount={snapshot?.silentHogs.length ?? 0}
        onSelectView={setActiveView}
        onChangeMode={actions.changeMode}
        onOpenCommandPalette={() => setPaletteOpen(true)}
        onOpenQuotaDrawer={() => setQuotaDrawerOpen(true)}
      />

      {/* Seamless Edge-to-Edge Main Desktop Canvas */}
      <div className="flex min-w-0 flex-1 flex-col lg:overflow-hidden">
        {/* Seamless 44px Titlebar */}
        <header className="flex h-[44px] shrink-0 items-center justify-between gap-4 border-b border-white/[0.065] bg-[#07090E] px-5">
          {/* Left: Mobile Brand + View Title + Active Mode */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="lg:hidden font-display text-[13.5px] font-semibold text-[#F1F5F9] whitespace-nowrap">
              DataSaver
            </span>
            <span className="lg:hidden text-white/15" aria-hidden="true">
              /
            </span>
            <h1 className="text-[13px] font-semibold tracking-tight text-[#F1F5F9] whitespace-nowrap">
              {VIEW_TITLES[activeView]}
            </h1>
            {snapshot && (
              <>
                <span className="hidden sm:inline text-white/15" aria-hidden="true">
                  ·
                </span>
                <span className="hidden sm:inline font-mono text-[11px] text-[#8494AA] whitespace-nowrap">
                  {MODE_LABELS[snapshot.mode]}
                </span>
              </>
            )}
          </div>

          {/* Compact Nav for < lg viewports */}
          <nav className="flex lg:hidden items-center gap-3 text-[12px]" aria-label="Compact navigation">
            {(['monitor', 'dns', 'mv3'] as ActiveView[]).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setActiveView(v)}
                className={`whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === v ? 'text-[#F1F5F9] font-medium' : 'text-[#94A3B8]'
                }`}
              >
                {VIEW_TITLES[v]}
              </button>
            ))}
          </nav>

          {/* Right: Clean Borderless Utility Triggers */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden sm:inline-flex h-7 items-center gap-2 rounded-md px-2 text-[11.5px] text-[#94A3B8] hover:bg-white/[0.04] hover:text-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Command className="h-3 w-3 text-[#8494AA]" aria-hidden="true" />
              <span>Commands</span>
              <kbd className="desktop-kbd">Ctrl K</kbd>
            </button>

            <span className="hidden sm:inline-block h-3.5 w-px bg-white/[0.08]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setQuotaDrawerOpen(true)}
              className="inline-flex h-7 items-center gap-1.5 rounded-md bg-white/[0.04] px-2.5 text-[11.5px] font-medium text-[#F1F5F9] hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="h-3 w-3 text-[#94A3B8]" aria-hidden="true" />
              <span>Quota Budget</span>
            </button>
          </div>
        </header>

        {/* Responsive Parity Bar (< lg screens: Daemon status, Context, & Operating Mode Switcher) */}
        <div className="flex lg:hidden flex-wrap items-center justify-between gap-2 border-b border-white/[0.065] bg-[#0D111A]/70 px-5 py-2 text-[11.5px]">
          <div className="flex items-center gap-3">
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
                    : 'text-[#FB7185]'
                }
              >
                {loading ? 'Connecting…' : daemonOnline ? 'Online' : 'Offline'}
              </span>
            </span>
            <span className="text-white/15" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-[#F1F5F9]">{snapshot?.context ?? '—'}</span>
          </div>

          <div role="radiogroup" aria-label="Operating Mode" className="flex items-center gap-1">
            {MODE_IDS.map((m) => {
              const disabled = pending.mode || !daemonOnline || !snapshot;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={snapshot?.mode === m}
                  disabled={disabled}
                  onClick={() => actions.changeMode(m)}
                  className={`rounded px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'
                  } ${
                    snapshot?.mode === m
                      ? 'bg-[#111722] text-[#F1F5F9]'
                      : 'text-[#8494AA] hover:text-[#F1F5F9]'
                  }`}
                >
                  {MODE_LABELS[m]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Full-Bleed Workspace Viewport */}
        <main className="flex flex-1 min-h-0 flex-col">
          {daemonOffline && (
            <div
              role="alert"
              className="flex items-center justify-between gap-4 border-b border-white/[0.065] bg-[#FB7185]/[0.07] px-5 py-2 text-[12px]"
            >
              <span className="text-[#F1F5F9]">
                {error ?? 'Unable to reach the local DataSaver daemon API. Retrying automatically.'}
              </span>
              <button
                type="button"
                onClick={retry}
                className="text-[11.5px] font-medium text-[#FB7185] hover:underline cursor-pointer shrink-0"
              >
                Retry now
              </button>
            </div>
          )}

          {activeView === 'monitor' && (
            <div className="flex flex-1 min-h-0 flex-col">
              {snapshot && (
                <SilentHogBanner
                  hogs={snapshot.silentHogs}
                  busyPid={pending.busyPid}
                  onTrim={actions.trimProcess}
                  onRequestFreeze={(hog) =>
                    setFreezeTarget({ pid: hog.pid, name: hog.name, ramMb: hog.ramMb })
                  }
                />
              )}

              {snapshot ? (
                <TelemetryBand
                  ram={snapshot.ram}
                  quota={snapshot.quota}
                  dns={snapshot.dns}
                  disk={snapshot.disk}
                  history={snapshot.history}
                  pollIntervalSeconds={pollIntervalSeconds}
                  autoTrimBusy={pending.autoTrim}
                  dnsToggleBusy={pending.dnsToggle}
                  cleaningTemp={pending.cleaningTemp}
                  onToggleAutoTrim={actions.toggleAutoTrim}
                  onToggleDns={actions.toggleDns}
                  onCleanTemp={actions.cleanTemp}
                  onOpenQuotaDrawer={() => setQuotaDrawerOpen(true)}
                />
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-12 border-b border-white/[0.065] bg-[#0D111A]/65 divide-y xl:divide-y-0 xl:divide-x divide-white/[0.065]">
                  {loading ? (
                    <>
                      <div className="xl:col-span-4 px-5 py-4 space-y-3">
                        <div className="h-3 w-28 rounded bg-white/[0.05] animate-pulse" />
                        <div className="h-6 w-36 rounded bg-white/[0.05] animate-pulse" />
                        <div className="h-[64px] w-full rounded bg-white/[0.03] animate-pulse" />
                        <div className="h-3 w-44 rounded bg-white/[0.04] animate-pulse" />
                      </div>
                      <div className="xl:col-span-4 px-5 py-4 space-y-3">
                        <div className="h-3 w-28 rounded bg-white/[0.05] animate-pulse" />
                        <div className="h-6 w-36 rounded bg-white/[0.05] animate-pulse" />
                        <div className="h-[64px] w-full rounded bg-white/[0.03] animate-pulse" />
                        <div className="h-3 w-44 rounded bg-white/[0.04] animate-pulse" />
                      </div>
                      <div className="xl:col-span-4 px-5 py-4 space-y-4">
                        <div className="h-3 w-28 rounded bg-white/[0.05] animate-pulse" />
                        <div className="h-5 w-32 rounded bg-white/[0.05] animate-pulse" />
                        <div className="border-t border-white/[0.065] pt-4 space-y-3">
                          <div className="h-3 w-28 rounded bg-white/[0.05] animate-pulse" />
                          <div className="h-5 w-32 rounded bg-white/[0.05] animate-pulse" />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="xl:col-span-12 px-5 py-6 text-center">
                      <p className="text-[12.5px] font-medium text-[#F1F5F9]">
                        Telemetry unavailable — waiting for DataSaver daemon
                      </p>
                      <p className="mt-1 text-[12px] text-[#8494AA]">
                        {error ?? 'Start the local daemon or configure VITE_DAEMON_URL to stream live metrics.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              <ProcessTable
                processes={snapshot?.processes ?? []}
                loading={loading}
                error={error}
                busyPid={pending.busyPid}
                hotkeysDisabled={modalOrDrawerOpen}
                onRetry={retry}
                onTrim={actions.trimProcess}
                onToggleEcoQos={actions.toggleEcoQos}
                onRequestFreeze={(proc) =>
                  setFreezeTarget({ pid: proc.pid, name: proc.name, ramMb: proc.ramMb })
                }
                onResume={actions.resumeProcess}
              />
            </div>
          )}

          {activeView === 'dns' &&
            (snapshot ? (
              <ConfigurationPanels
                quota={snapshot.quota}
                dns={snapshot.dns}
                savingQuota={pending.savingQuota}
                blockingDomain={pending.blockingDomain}
                dnsToggleBusy={pending.dnsToggle}
                onSaveQuota={actions.saveQuotaConfig}
                onBlockDomain={actions.blockDomain}
                onToggleDns={actions.toggleDns}
              />
            ) : (
              <ViewStatePanel
                variant={loading ? 'loading' : 'error'}
                title={loading ? 'Loading DNS & Quota rules…' : 'DNS & Quota settings unavailable'}
                message={error}
                onRetry={retry}
              />
            ))}

          {activeView === 'mv3' &&
            (snapshot ? (
              <BrowserExtensionView
                mv3={snapshot.mv3}
                daemonOnline={daemonOnline}
                mode={snapshot.mode}
                busy={pending.mv3}
                onUpdateMv3={actions.updateMv3Config}
                onOpenDashboard={() => setActiveView('monitor')}
              />
            ) : (
              <ViewStatePanel
                variant={loading ? 'loading' : 'error'}
                title={
                  loading
                    ? 'Loading Browser Extension status…'
                    : 'Browser Extension sync unavailable'
                }
                message={error}
                onRetry={retry}
              />
            ))}
        </main>
      </div>

      {/* Slide-Over Quota Budget Drawer */}
      <QuotaDrawer
        open={quotaDrawerOpen}
        quota={snapshot?.quota ?? null}
        loading={loading}
        connectionError={error}
        saving={pending.savingQuota}
        onRetry={retry}
        onClose={() => setQuotaDrawerOpen(false)}
        onSave={actions.saveQuotaConfig}
      />

      {/* Ctrl+K Command Palette */}
      <CommandPalette
        open={paletteOpen}
        snapshot={snapshot}
        onClose={() => setPaletteOpen(false)}
        onSelectView={setActiveView}
        onChangeMode={actions.changeMode}
        onToggleAutoTrim={actions.toggleAutoTrim}
        onToggleDns={actions.toggleDns}
        onCleanTemp={actions.cleanTemp}
        onOpenQuotaDrawer={() => setQuotaDrawerOpen(true)}
        onTrimProcess={actions.trimProcess}
      />

      {/* Deep Freeze Confirmation Modal */}
      <FreezeConfirmModal
        target={freezeTarget}
        busy={freezeTarget !== null && pending.busyPid === freezeTarget.pid}
        onCancel={() => setFreezeTarget(null)}
        onConfirm={handleConfirmFreeze}
      />

      {/* Global Feedback Toasts */}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
