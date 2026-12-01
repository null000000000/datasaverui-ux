import { useCallback, useEffect, useRef, useState } from 'react';
import { daemonApi, getPollIntervalMs } from '../services/daemonApi';
import type {
  AsyncStatus,
  DaemonSnapshot,
  OperatingMode,
  PendingActionsState,
  ProcessEntry,
  SaveQuotaConfigRequest,
  ToastTone,
  UpdateMv3ConfigRequest,
} from '../types';

const MODE_LABELS: Record<OperatingMode, string> = {
  balanced: 'Balanced',
  quota_survival: 'Quota Survival',
  dev_focus: 'Dev Focus',
};

const INITIAL_PENDING: PendingActionsState = {
  mode: false,
  autoTrim: false,
  dnsToggle: false,
  busyPid: null,
  cleaningTemp: false,
  savingQuota: false,
  blockingDomain: false,
  mv3: false,
};

interface UseDaemonControllerOptions {
  onNotify: (title: string, tone: ToastTone, detail?: string) => void;
}

export function useDaemonController({ onNotify }: UseDaemonControllerOptions) {
  const [snapshot, setSnapshot] = useState<DaemonSnapshot | null>(null);
  const [status, setStatus] = useState<AsyncStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [daemonOffline, setDaemonOffline] = useState(false);
  const [pending, setPending] = useState<PendingActionsState>(INITIAL_PENDING);

  const pollIntervalMs = getPollIntervalMs();
  const abortRef = useRef<AbortController | null>(null);
  const hasSnapshotRef = useRef(false);

  const fetchStatus = useCallback(async (isManualRetry = false) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    if (isManualRetry && !hasSnapshotRef.current) {
      setStatus('loading');
    }

    try {
      const data = await daemonApi.getStatus(controller.signal);
      hasSnapshotRef.current = true;
      setSnapshot(data);
      setDaemonOffline(!data.daemonOnline);
      setError(null);
      setStatus('ready');
    } catch (err) {
      if (controller.signal.aborted) return;
      const message =
        err instanceof Error ? err.message : 'Unable to reach the DataSaver daemon API.';
      setDaemonOffline(true);
      setError(message);
      setStatus((prev) => (prev === 'ready' ? 'ready' : 'error'));
    }
  }, []);

  useEffect(() => {
    void fetchStatus();
    const timer = window.setInterval(() => {
      void fetchStatus();
    }, pollIntervalMs);

    return () => {
      window.clearInterval(timer);
      abortRef.current?.abort();
    };
  }, [fetchStatus, pollIntervalMs]);

  const applyMutationSnapshot = useCallback(
    async (nextSnapshot?: DaemonSnapshot) => {
      if (nextSnapshot) {
        hasSnapshotRef.current = true;
        setSnapshot(nextSnapshot);
        setDaemonOffline(!nextSnapshot.daemonOnline);
        setError(null);
        setStatus('ready');
      } else {
        await fetchStatus();
      }
    },
    [fetchStatus]
  );

  const changeMode = useCallback(
    async (nextMode: OperatingMode) => {
      if (!snapshot || snapshot.mode === nextMode) return;
      setPending((prev) => ({ ...prev, mode: true }));
      try {
        const res = await daemonApi.setMode({ mode: nextMode });
        await applyMutationSnapshot(res.snapshot);
        onNotify(
          `Mode: ${MODE_LABELS[nextMode]}`,
          nextMode === 'quota_survival' ? 'emerald' : 'cyan',
          res.message
        );
      } catch (err) {
        onNotify(
          'Failed to change mode',
          'rose',
          err instanceof Error ? err.message : undefined
        );
      } finally {
        setPending((prev) => ({ ...prev, mode: false }));
      }
    },
    [snapshot, applyMutationSnapshot, onNotify]
  );

  const toggleAutoTrim = useCallback(
    async (enabled: boolean) => {
      setPending((prev) => ({ ...prev, autoTrim: true }));
      try {
        const res = await daemonApi.setAutoTrim({ enabled });
        await applyMutationSnapshot(res.snapshot);
        onNotify(
          `Auto-Trim ${enabled ? 'enabled' : 'disabled'}`,
          'cyan',
          res.message
        );
      } catch (err) {
        onNotify(
          'Failed to update Auto-Trim',
          'rose',
          err instanceof Error ? err.message : undefined
        );
      } finally {
        setPending((prev) => ({ ...prev, autoTrim: false }));
      }
    },
    [applyMutationSnapshot, onNotify]
  );

  const trimProcess = useCallback(
    async (pid: number) => {
      setPending((prev) => ({ ...prev, busyPid: pid }));
      try {
        const res = await daemonApi.trimProcess({ pid });
        await applyMutationSnapshot(res.snapshot);
        const detail =
          typeof res.freedMb === 'number'
            ? `Reclaimed ${res.freedMb.toLocaleString()} MB from Working Set`
            : res.message;
        onNotify(`Trimmed PID ${res.pid} (${res.name})`, 'cyan', detail);
      } catch (err) {
        onNotify('Trim failed', 'rose', err instanceof Error ? err.message : undefined);
      } finally {
        setPending((prev) => ({ ...prev, busyPid: null }));
      }
    },
    [applyMutationSnapshot, onNotify]
  );

  const toggleEcoQos = useCallback(
    async (proc: ProcessEntry) => {
      setPending((prev) => ({ ...prev, busyPid: proc.pid }));
      try {
        const res = await daemonApi.toggleEcoQos({ pid: proc.pid, enabled: !proc.isEcoQos });
        await applyMutationSnapshot(res.snapshot);
        onNotify(
          res.isEcoQos
            ? `EcoQoS enabled for ${res.name}`
            : `Restored Normal priority for ${res.name}`,
          'emerald',
          `PID ${res.pid}`
        );
      } catch (err) {
        onNotify('QoS update failed', 'rose', err instanceof Error ? err.message : undefined);
      } finally {
        setPending((prev) => ({ ...prev, busyPid: null }));
      }
    },
    [applyMutationSnapshot, onNotify]
  );

  const freezeProcess = useCallback(
    async (pid: number): Promise<boolean> => {
      setPending((prev) => ({ ...prev, busyPid: pid }));
      try {
        const res = await daemonApi.freezeProcess({ pid });
        await applyMutationSnapshot(res.snapshot);
        const detailParts = [`PID ${res.pid} suspended`];
        if (typeof res.freedMb === 'number') {
          detailParts.push(`${res.freedMb.toLocaleString()} MB released`);
        }
        onNotify(`Deep Freeze activated for ${res.name}`, 'violet', detailParts.join(' · '));
        return true;
      } catch (err) {
        onNotify('Deep Freeze failed', 'rose', err instanceof Error ? err.message : undefined);
        return false;
      } finally {
        setPending((prev) => ({ ...prev, busyPid: null }));
      }
    },
    [applyMutationSnapshot, onNotify]
  );

  const resumeProcess = useCallback(
    async (pid: number) => {
      setPending((prev) => ({ ...prev, busyPid: pid }));
      try {
        const res = await daemonApi.resumeProcess({ pid });
        await applyMutationSnapshot(res.snapshot);
        onNotify(`Resumed ${res.name}`, 'violet', `PID ${res.pid} threads restored`);
      } catch (err) {
        onNotify('Resume failed', 'rose', err instanceof Error ? err.message : undefined);
      } finally {
        setPending((prev) => ({ ...prev, busyPid: null }));
      }
    },
    [applyMutationSnapshot, onNotify]
  );

  const toggleDns = useCallback(
    async (enabled: boolean) => {
      setPending((prev) => ({ ...prev, dnsToggle: true }));
      try {
        const res = await daemonApi.toggleDns({ enabled });
        await applyMutationSnapshot(res.snapshot);
        onNotify(
          `DNS Sinkhole ${enabled ? 'active' : 'paused'}`,
          enabled ? 'emerald' : 'cyan',
          res.message
        );
      } catch (err) {
        onNotify(
          'Failed to toggle DNS Sinkhole',
          'rose',
          err instanceof Error ? err.message : undefined
        );
      } finally {
        setPending((prev) => ({ ...prev, dnsToggle: false }));
      }
    },
    [applyMutationSnapshot, onNotify]
  );

  const blockDomain = useCallback(
    async (domain: string): Promise<boolean> => {
      setPending((prev) => ({ ...prev, blockingDomain: true }));
      try {
        const res = await daemonApi.blockDomain({ domain });
        await applyMutationSnapshot(res.snapshot);
        onNotify(`Blocked ${res.domain}`, 'emerald', `${res.domain} → 0.0.0.0`);
        return true;
      } catch (err) {
        onNotify('Failed to block domain', 'rose', err instanceof Error ? err.message : undefined);
        return false;
      } finally {
        setPending((prev) => ({ ...prev, blockingDomain: false }));
      }
    },
    [applyMutationSnapshot, onNotify]
  );

  const cleanTemp = useCallback(async () => {
    setPending((prev) => ({ ...prev, cleaningTemp: true }));
    try {
      const res = await daemonApi.cleanTemp();
      await applyMutationSnapshot(res.snapshot);
      const detail =
        typeof res.freeGb === 'number' && typeof res.freePercent === 'number'
          ? `NVMe now ${res.freeGb.toFixed(1)} GB free (${res.freePercent.toFixed(1)}%)`
          : res.message;
      onNotify(`Cleaned Temp (${res.freedMb.toLocaleString()} MB freed)`, 'violet', detail);
    } catch (err) {
      onNotify('Clean Temp failed', 'rose', err instanceof Error ? err.message : undefined);
    } finally {
      setPending((prev) => ({ ...prev, cleaningTemp: false }));
    }
  }, [applyMutationSnapshot, onNotify]);

  const saveQuotaConfig = useCallback(
    async (payload: SaveQuotaConfigRequest): Promise<boolean> => {
      setPending((prev) => ({ ...prev, savingQuota: true }));
      try {
        const res = await daemonApi.saveQuotaConfig(payload);
        await applyMutationSnapshot(res.snapshot);
        onNotify(
          'Quota budget saved',
          'emerald',
          `${payload.monthlyQuotaGb} GB/mo · renews day ${payload.renewalDay}`
        );
        return true;
      } catch (err) {
        onNotify(
          'Failed to save quota config',
          'rose',
          err instanceof Error ? err.message : undefined
        );
        return false;
      } finally {
        setPending((prev) => ({ ...prev, savingQuota: false }));
      }
    },
    [applyMutationSnapshot, onNotify]
  );

  const updateMv3Config = useCallback(
    async (payload: UpdateMv3ConfigRequest) => {
      setPending((prev) => ({ ...prev, mv3: true }));
      try {
        const res = await daemonApi.updateMv3Config(payload);
        await applyMutationSnapshot(res.snapshot);
        onNotify('Extension policy updated', 'emerald', res.message);
      } catch (err) {
        onNotify(
          'Failed to update extension settings',
          'rose',
          err instanceof Error ? err.message : undefined
        );
      } finally {
        setPending((prev) => ({ ...prev, mv3: false }));
      }
    },
    [applyMutationSnapshot, onNotify]
  );

  const daemonOnline = Boolean(snapshot?.daemonOnline) && !daemonOffline;

  return {
    snapshot,
    status,
    loading: status === 'loading',
    error,
    daemonOffline,
    daemonOnline,
    pollIntervalSeconds: pollIntervalMs / 1000,
    pending,
    retry: () => void fetchStatus(true),
    actions: {
      changeMode,
      toggleAutoTrim,
      trimProcess,
      toggleEcoQos,
      freezeProcess,
      resumeProcess,
      toggleDns,
      blockDomain,
      cleanTemp,
      saveQuotaConfig,
      updateMv3Config,
    },
  };
}
